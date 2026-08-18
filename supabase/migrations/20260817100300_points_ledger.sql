-- ---------------------------------------------------------------------------
-- RBAC — step 4 of 5: points as an auditable ledger.
--
-- Deliberately NOT stored as users.points = N. Every award is a row explaining
-- who earned it, from which request, under which rule, and when — so a balance
-- is always reconstructable and a mistake is reversed by a compensating entry
-- rather than by silently editing a number.
--
-- BUSINESS POLICY IS NOT DECIDED HERE. The rule rows below ship inactive with
-- zero values. Point worth, commission rates, payout thresholds and tiers are
-- pending business configuration and must be set by an authorized user through
-- the dashboard. Nothing in this migration converts points into money.
-- ---------------------------------------------------------------------------

-- 1) Configurable rules -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.points_rules (
  key          text PRIMARY KEY,
  label        text NOT NULL,
  points_value numeric(12,4) NOT NULL DEFAULT 0,
  is_active    boolean NOT NULL DEFAULT false,
  description  text,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  updated_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

INSERT INTO public.points_rules (key, label, points_value, is_active, description) VALUES
  ('referral_converted_customer', 'نقاط لكل عميل محال تم تأكيده', 0, false,
   'تُمنح مرة واحدة لكل طلب محال بعد تأكيد قيمة الخدمة. القيمة غير محددة بعد — بانتظار اعتماد سياسة العمل.'),
  ('referral_value_per_unit',     'نقاط لكل وحدة من قيمة الخدمة',  0, false,
   'تُضرب في قيمة الخدمة المؤكدة. القيمة غير محددة بعد — بانتظار اعتماد سياسة العمل.')
ON CONFLICT (key) DO NOTHING;

-- 2) The ledger ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.points_ledger (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_id   uuid REFERENCES public.service_requests(id) ON DELETE SET NULL,
  rule_key     text REFERENCES public.points_rules(key) ON DELETE SET NULL,
  points       numeric(12,4) NOT NULL,
  reason       text NOT NULL,
  reverses_id  uuid REFERENCES public.points_ledger(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  created_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS points_ledger_user_idx
  ON public.points_ledger (user_id, created_at DESC);

-- Idempotency guard: one award per (user, request, rule) unless it is a
-- reversal. This is what stops the same business event paying out twice.
CREATE UNIQUE INDEX IF NOT EXISTS points_ledger_unique_award
  ON public.points_ledger (user_id, request_id, rule_key)
  WHERE reverses_id IS NULL;

-- 3) Balance ------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.points_balance(_user_id uuid)
RETURNS numeric
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(points), 0)::numeric
  FROM public.points_ledger
  WHERE user_id = _user_id;
$$;
REVOKE ALL ON FUNCTION public.points_balance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.points_balance(uuid) TO authenticated;

-- 4) Awarding -----------------------------------------------------------------
-- The gate is the confirmed service value, not the existence of a lead: filling
-- in a public form earns nothing. Requires an attributed referrer and an
-- explicitly confirmed value, and only pays for rules that are switched on.
CREATE OR REPLACE FUNCTION public.admin_award_referral_points(_request_id uuid)
RETURNS numeric
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _referrer uuid;
  _value numeric;
  _confirmed timestamptz;
  _rule public.points_rules%ROWTYPE;
  _awarded numeric := 0;
  _points numeric;
BEGIN
  IF NOT public.has_permission(auth.uid(), 'points.manage') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT referrer_user_id, service_value, value_confirmed_at
    INTO _referrer, _value, _confirmed
  FROM public.service_requests
  WHERE id = _request_id;

  IF _referrer IS NULL THEN
    RAISE EXCEPTION 'request has no referrer';
  END IF;
  IF _confirmed IS NULL THEN
    RAISE EXCEPTION 'service value is not confirmed yet';
  END IF;

  FOR _rule IN
    SELECT * FROM public.points_rules WHERE is_active = true AND points_value <> 0
  LOOP
    _points := CASE _rule.key
                 WHEN 'referral_converted_customer' THEN _rule.points_value
                 WHEN 'referral_value_per_unit'     THEN _rule.points_value * COALESCE(_value, 0)
                 ELSE 0
               END;
    IF _points <> 0 THEN
      -- ON CONFLICT DO NOTHING makes a repeated call harmless instead of
      -- double-paying; the unique index above is the real guarantee.
      INSERT INTO public.points_ledger (user_id, request_id, rule_key, points, reason, created_by)
      VALUES (_referrer, _request_id, _rule.key, _points, _rule.label, auth.uid())
      ON CONFLICT DO NOTHING;
      _awarded := _awarded + _points;
    END IF;
  END LOOP;

  RETURN _awarded;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_award_referral_points(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_award_referral_points(uuid) TO authenticated;

-- Reversal writes a compensating entry; history is never rewritten.
CREATE OR REPLACE FUNCTION public.admin_reverse_points(_entry_id uuid, _reason text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _e public.points_ledger%ROWTYPE;
BEGIN
  IF NOT public.has_permission(auth.uid(), 'points.manage') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF coalesce(trim(_reason), '') = '' THEN
    RAISE EXCEPTION 'reason is required';
  END IF;

  SELECT * INTO _e FROM public.points_ledger WHERE id = _entry_id;
  IF _e.id IS NULL THEN
    RAISE EXCEPTION 'entry not found';
  END IF;
  IF EXISTS (SELECT 1 FROM public.points_ledger WHERE reverses_id = _entry_id) THEN
    RAISE EXCEPTION 'entry already reversed';
  END IF;

  INSERT INTO public.points_ledger (user_id, request_id, rule_key, points, reason, reverses_id, created_by)
  VALUES (_e.user_id, _e.request_id, _e.rule_key, -_e.points, trim(_reason), _entry_id, auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.admin_reverse_points(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reverse_points(uuid, text) TO authenticated;

-- 5) RLS ----------------------------------------------------------------------
GRANT SELECT ON public.points_ledger TO authenticated;
GRANT SELECT ON public.points_rules TO authenticated;
GRANT UPDATE ON public.points_rules TO authenticated;
GRANT ALL ON public.points_ledger TO service_role;
GRANT ALL ON public.points_rules TO service_role;

ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users read own points" ON public.points_ledger;
CREATE POLICY "users read own points" ON public.points_ledger
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.has_permission(auth.uid(), 'points.read_own'));

DROP POLICY IF EXISTS "permitted staff read all points" ON public.points_ledger;
CREATE POLICY "permitted staff read all points" ON public.points_ledger
  FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'points.read_all'));

-- No INSERT/UPDATE/DELETE policy: the ledger is append-only through the
-- SECURITY DEFINER functions above. Nobody can hand themselves points.

DROP POLICY IF EXISTS "staff read points rules" ON public.points_rules;
CREATE POLICY "staff read points rules" ON public.points_rules
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "points managers update rules" ON public.points_rules;
CREATE POLICY "points managers update rules" ON public.points_rules
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'points.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'points.manage'));
