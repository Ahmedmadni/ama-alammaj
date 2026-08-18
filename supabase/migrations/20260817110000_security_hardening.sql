-- ---------------------------------------------------------------------------
-- Security hardening — fixes for H-1, H-2, H-3, M-1, M-2, L-1 from the audit
-- of the RBAC/referral/points work. One focused migration, no new tables
-- except the single column M-2 needs.
-- ---------------------------------------------------------------------------

-- ===========================================================================
-- H-1 / H-2 — IDOR in SECURITY DEFINER lookups that accept an arbitrary
-- _user_id. Each was reachable directly via REST with anyone's UUID.
--
-- Fix pattern, applied identically to has_role, has_permission, is_staff,
-- and points_balance: a caller may always query themselves; querying someone
-- else requires 'roles.read' (or, for points, 'points.read_all'). Internal
-- callers that already pass auth.uid() are completely unaffected — the
-- self-check is a no-op for them. The one internal cross-user call
-- (admin_assign_request checking the assignee's requests.update) still works
-- because only an admin can reach that RPC, and admin holds roles.read.
-- ===========================================================================

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    (_user_id = auth.uid() OR public.has_permission(auth.uid(), 'roles.read'))
    AND EXISTS (
      SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
    );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _key text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    (
      _user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.user_roles ur
        JOIN public.role_permissions rp ON rp.role = ur.role
        WHERE ur.user_id = auth.uid() AND rp.permission_key = 'roles.read'
      )
    )
    AND EXISTS (
      SELECT 1 FROM public.user_roles ur
      JOIN public.role_permissions rp ON rp.role = ur.role
      WHERE ur.user_id = _user_id AND rp.permission_key = _key
    );
$$;
-- Written inline (not via has_permission(auth.uid(),'roles.read')) to avoid a
-- function calling itself under a different name during evaluation planning.

CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    (_user_id = auth.uid() OR public.has_permission(auth.uid(), 'roles.read'))
    AND EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin','manager','employee','marketer','content_editor','accountant','support')
    );
$$;

-- points_balance is a standalone RPC (not embedded in a policy's USING
-- clause), so it can afford to RAISE — giving the caller an explicit,
-- unambiguous rejection instead of a "0" that could be misread as a real
-- empty balance.
CREATE OR REPLACE FUNCTION public.points_balance(_user_id uuid)
RETURNS numeric
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _user_id IS DISTINCT FROM auth.uid()
     AND NOT public.has_permission(auth.uid(), 'points.read_all') THEN
    RAISE EXCEPTION 'not authorized to read this balance';
  END IF;

  RETURN COALESCE(
    (SELECT SUM(points) FROM public.points_ledger WHERE user_id = _user_id),
    0
  )::numeric;
END;
$$;

-- ===========================================================================
-- H-3 — protect the role/permission matrix in the database, not just the UI.
--
-- Without this, any user holding roles.manage — including one an admin
-- mistakenly hands the toggle to — could grant roles.manage/users.manage to
-- a non-admin role (permanent escalation), or strip dashboard.access /
-- roles.manage / users.manage from admin (permanent lockout, since nobody
-- would then be able to grant admin anything back through the app).
-- ===========================================================================

CREATE OR REPLACE FUNCTION public.guard_role_permissions()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.permission_key IN ('roles.manage', 'users.manage') AND NEW.role <> 'admin' THEN
      RAISE EXCEPTION 'permission % may only be granted to admin', NEW.permission_key;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.role = 'admin' AND OLD.permission_key IN ('dashboard.access', 'roles.manage', 'users.manage') THEN
      RAISE EXCEPTION 'permission % cannot be revoked from admin', OLD.permission_key;
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS role_permissions_guard ON public.role_permissions;
CREATE TRIGGER role_permissions_guard
  BEFORE INSERT OR DELETE ON public.role_permissions
  FOR EACH ROW EXECUTE FUNCTION public.guard_role_permissions();

-- Every other permission (requests.approve, points.manage, etc.) is still
-- freely grantable to any role by whoever holds roles.manage — only the
-- three that control the authorization system itself are locked down.

-- ===========================================================================
-- M-1 — service_request_actions: stop a client from hand-inserting a
-- privileged audit entry (e.g. action_type='approved') via direct REST,
-- since the review/assignment/value RPCs already write their own entries
-- through SECURITY DEFINER and bypass this policy entirely. A client insert
-- is only ever the manual "take action" form, so reserved types are simply
-- excluded from that path rather than mapped to a matching permission —
-- there is no legitimate direct-client reason to write them.
-- ===========================================================================

DROP POLICY IF EXISTS "permitted staff log own actions" ON public.service_request_actions;
CREATE POLICY "permitted staff log own actions"
  ON public.service_request_actions FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission(auth.uid(), 'requests.update')
    AND performed_by = auth.uid()
    AND action_type NOT IN ('approved', 'rejected', 'deleted', 'assigned', 'unassigned', 'value_confirmed')
  );

-- ===========================================================================
-- M-2 — allow Grant -> Reverse -> Re-grant without touching ledger history.
--
-- The original unique index (user_id, request_id, rule_key) WHERE
-- reverses_id IS NULL blocked a second legitimate grant after a reversal,
-- because the reversed *original* row still counted toward uniqueness. A new
-- boolean flag marks that original as no longer active, without altering its
-- points/reason/timestamp — the ledger stays append-only and fully readable.
-- ===========================================================================

ALTER TABLE public.points_ledger
  ADD COLUMN IF NOT EXISTS superseded boolean NOT NULL DEFAULT false;

DROP INDEX IF EXISTS points_ledger_unique_award;
CREATE UNIQUE INDEX points_ledger_unique_award
  ON public.points_ledger (user_id, request_id, rule_key)
  WHERE reverses_id IS NULL AND NOT superseded;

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

  -- Frees the (user, request, rule) slot for a future legitimate re-grant;
  -- the original row's points/reason/timestamp are untouched.
  UPDATE public.points_ledger SET superseded = true WHERE id = _entry_id;
END;
$$;

-- ===========================================================================
-- L-1 — align admin_delete_service_request with the permission model instead
-- of the legacy has_role('admin') check. requests.delete is granted to admin
-- only (see 20260817100100), so behaviour is unchanged today; this just
-- removes the last authorization path that bypasses the permission layer.
-- ===========================================================================

CREATE OR REPLACE FUNCTION public.admin_delete_service_request(_id uuid, _reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _r public.service_requests%ROWTYPE;
BEGIN
  IF NOT public.has_permission(auth.uid(), 'requests.delete') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT * INTO _r FROM public.service_requests WHERE id = _id;
  IF _r.id IS NULL THEN
    RAISE EXCEPTION 'request not found';
  END IF;
  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (_id, 'deleted',
          'حذف الطلب: ' || _r.name || ' · ' || _r.phone || ' · ' || _r.service
          || coalesce(' — السبب: ' || nullif(trim(_reason), ''), ''),
          auth.uid());
  DELETE FROM public.service_requests WHERE id = _id;
END; $$;
