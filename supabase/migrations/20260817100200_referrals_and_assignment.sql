-- ---------------------------------------------------------------------------
-- RBAC — step 3 of 5: staff profiles, referral links, and assignment.
--
-- Reuses the existing lead pipeline instead of adding a parallel one: there is
-- no separate customers table in this project — a "customer" is a row in
-- service_requests that has progressed through the status lifecycle. So the
-- referral and assignment facts are attached to service_requests directly.
-- ---------------------------------------------------------------------------

-- 1) Staff profile + referral code -------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  user_id          uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code    text UNIQUE,
  referral_enabled boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER staff_profiles_set_updated_at
  BEFORE UPDATE ON public.staff_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Opaque, URL-safe code. Deliberately not derived from email or user id so the
-- public link leaks no personal data. Ambiguous characters are excluded.
CREATE OR REPLACE FUNCTION public.generate_referral_code()
RETURNS text
LANGUAGE plpgsql VOLATILE SET search_path = public AS $$
DECLARE
  _alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  _code text;
  _i int;
BEGIN
  LOOP
    _code := '';
    FOR _i IN 1..8 LOOP
      _code := _code || substr(_alphabet, 1 + floor(random() * length(_alphabet))::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.staff_profiles WHERE referral_code = _code);
  END LOOP;
  RETURN _code;
END;
$$;
REVOKE ALL ON FUNCTION public.generate_referral_code() FROM PUBLIC, anon, authenticated;

-- Enabling referral for a user is an administrative act (referrals.manage).
CREATE OR REPLACE FUNCTION public.admin_set_referral_enabled(_user_id uuid, _enabled boolean)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _code text;
BEGIN
  IF NOT public.has_permission(auth.uid(), 'referrals.manage') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  INSERT INTO public.staff_profiles (user_id, referral_enabled)
  VALUES (_user_id, _enabled)
  ON CONFLICT (user_id) DO UPDATE SET referral_enabled = EXCLUDED.referral_enabled;

  -- Issue a code on first enable; never rotate an existing one, because links
  -- already shared in the wild must keep resolving.
  SELECT referral_code INTO _code FROM public.staff_profiles WHERE user_id = _user_id;
  IF _enabled AND _code IS NULL THEN
    _code := public.generate_referral_code();
    UPDATE public.staff_profiles SET referral_code = _code WHERE user_id = _user_id;
  END IF;

  RETURN _code;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_referral_enabled(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_referral_enabled(uuid, boolean) TO authenticated;

-- 2) Referral + assignment columns on the lead pipeline -----------------------
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS referrer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS referred_at timestamptz,
  ADD COLUMN IF NOT EXISTS assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz,
  ADD COLUMN IF NOT EXISTS service_value numeric(12,2),
  ADD COLUMN IF NOT EXISTS value_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS value_confirmed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS service_requests_referrer_idx
  ON public.service_requests (referrer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS service_requests_assigned_idx
  ON public.service_requests (assigned_to, created_at DESC);

-- 3) Public referral resolution ----------------------------------------------
-- The landing page needs to know whether a code is real, WITHOUT learning who
-- owns it. Returns a boolean and nothing else.
CREATE OR REPLACE FUNCTION public.referral_code_is_active(_code text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.staff_profiles
    WHERE referral_code = upper(trim(_code)) AND referral_enabled = true
  );
$$;
REVOKE ALL ON FUNCTION public.referral_code_is_active(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.referral_code_is_active(text) TO anon, authenticated;

-- Attaches the referral to this visitor's draft row. The visitor never sends a
-- user id — only the public code — and the owner is resolved server-side, so a
-- caller cannot attribute a lead to an arbitrary user.
--
-- Once set, the referrer is never overwritten: first touch wins, which stops a
-- second link from stealing an already-attributed lead.
CREATE OR REPLACE FUNCTION public.attach_referral_to_draft(_token uuid, _code text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _owner uuid;
BEGIN
  IF _token IS NULL OR coalesce(trim(_code), '') = '' THEN
    RETURN false;
  END IF;

  SELECT user_id INTO _owner
  FROM public.staff_profiles
  WHERE referral_code = upper(trim(_code)) AND referral_enabled = true;

  IF _owner IS NULL THEN
    RETURN false;
  END IF;

  UPDATE public.service_requests
     SET referrer_user_id = _owner,
         referred_at = now()
   WHERE draft_token = _token
     AND referrer_user_id IS NULL;

  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.attach_referral_to_draft(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.attach_referral_to_draft(uuid, text) TO anon, authenticated;

-- 4) Assignment ---------------------------------------------------------------
-- Only a user holding requests.assign may route work, and only to someone who
-- can actually act on it (requests.update). Recorded for audit.
CREATE OR REPLACE FUNCTION public.admin_assign_request(_id uuid, _assignee uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _status text;
BEGIN
  IF NOT public.has_permission(auth.uid(), 'requests.assign') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF _assignee IS NOT NULL AND NOT public.has_permission(_assignee, 'requests.update') THEN
    RAISE EXCEPTION 'assignee cannot act on requests';
  END IF;

  -- Assignment comes AFTER approval. Routing an unreviewed draft to an employee
  -- would let follow-up start on a lead the administrator never accepted.
  SELECT status INTO _status FROM public.service_requests WHERE id = _id;
  IF _status IS NULL THEN
    RAISE EXCEPTION 'request not found';
  END IF;
  IF _assignee IS NOT NULL AND _status IN ('incomplete','new','rejected') THEN
    RAISE EXCEPTION 'request must be approved before it can be assigned';
  END IF;

  UPDATE public.service_requests
     SET assigned_to = _assignee,
         assigned_by = auth.uid(),
         assigned_at = CASE WHEN _assignee IS NULL THEN NULL ELSE now() END,
         status = CASE
                    WHEN _assignee IS NOT NULL AND status = 'qualified' THEN 'assigned'
                    ELSE status
                  END
   WHERE id = _id;

  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (
    _id,
    CASE WHEN _assignee IS NULL THEN 'unassigned' ELSE 'assigned' END,
    CASE WHEN _assignee IS NULL THEN 'إلغاء الإسناد' ELSE 'إسناد مهمة التواصل' END,
    auth.uid()
  );
END;
$$;
REVOKE ALL ON FUNCTION public.admin_assign_request(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_assign_request(uuid, uuid) TO authenticated;

-- 5) Confirming the delivered service value ----------------------------------
-- This is the business event that later makes value-based points payable. It is
-- deliberately a separate, permissioned step — never a side effect of a lead
-- being created.
CREATE OR REPLACE FUNCTION public.admin_confirm_service_value(_id uuid, _value numeric)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Dedicated permission, NOT requests.update: this number drives how many
  -- points a referrer is paid, so an employee who may follow up on a customer
  -- must not be able to set it — otherwise anyone with follow-up rights could
  -- inflate the value behind their own referral.
  IF NOT public.has_permission(auth.uid(), 'requests.confirm_value') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _value IS NULL OR _value < 0 THEN
    RAISE EXCEPTION 'invalid service value';
  END IF;

  UPDATE public.service_requests
     SET service_value = _value,
         value_confirmed_at = now(),
         value_confirmed_by = auth.uid()
   WHERE id = _id;

  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (_id, 'value_confirmed', 'تأكيد قيمة الخدمة', auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.admin_confirm_service_value(uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_confirm_service_value(uuid, numeric) TO authenticated;

-- 6) staff_profiles RLS -------------------------------------------------------
GRANT SELECT ON public.staff_profiles TO authenticated;
GRANT ALL ON public.staff_profiles TO service_role;
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;

-- A user may read their own profile (to display their referral link).
DROP POLICY IF EXISTS "users read own staff profile" ON public.staff_profiles;
CREATE POLICY "users read own staff profile" ON public.staff_profiles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "referral managers read all profiles" ON public.staff_profiles;
CREATE POLICY "referral managers read all profiles" ON public.staff_profiles
  FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'referrals.read_all'));

-- No INSERT/UPDATE/DELETE policy at all: the table is written exclusively by
-- the SECURITY DEFINER function above. A marketer therefore cannot issue
-- themselves a code, enable their own referral, or change the code they hold.
