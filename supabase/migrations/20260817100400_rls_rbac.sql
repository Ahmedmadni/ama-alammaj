-- ---------------------------------------------------------------------------
-- RBAC — step 5 of 5: authorization on the lead pipeline.
--
-- Three distinct read scopes:
--   admin / manager / employee / support / accountant -> every request
--   marketer                                          -> only own referrals
--   everyone else (incl. role 'user')                 -> nothing
--
-- Enforced in the database, so calling the REST API directly with a marketer's
-- token returns exactly the same restricted set the dashboard shows.
-- ---------------------------------------------------------------------------

-- 1) Replace the admin-only read policy with permission-based scopes ----------
DROP POLICY IF EXISTS "admins read service requests" ON public.service_requests;

CREATE POLICY "staff read all requests"
  ON public.service_requests FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'requests.read_all'));

-- A marketer sees a row only while it is attributed to them. There is no way to
-- widen this from the client: referrer_user_id is compared to the session's own
-- uid, not to anything the caller sends.
CREATE POLICY "referrers read own referred requests"
  ON public.service_requests FOR SELECT TO authenticated
  USING (
    referrer_user_id = auth.uid()
    AND public.has_permission(auth.uid(), 'requests.read_own')
  );

-- 2) Writes -------------------------------------------------------------------
DROP POLICY IF EXISTS "admins update service requests" ON public.service_requests;
CREATE POLICY "permitted staff update requests"
  ON public.service_requests FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'requests.update'))
  WITH CHECK (public.has_permission(auth.uid(), 'requests.update'));

DROP POLICY IF EXISTS "admins delete service requests" ON public.service_requests;
CREATE POLICY "permitted staff delete requests"
  ON public.service_requests FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'requests.delete'));

-- A marketer holds requests.read_own but NOT requests.update, so no UPDATE
-- policy matches them: they cannot edit a lead even though they can see it.

-- 3) Column-level guards ------------------------------------------------------
-- RLS alone cannot express "this column may not change", because WITH CHECK
-- only sees the new row. A trigger is the correct tool for comparing old to new.
--
-- This closes the attacks that row-level policies would otherwise miss:
--   * an employee re-pointing referrer_user_id at themselves to farm points
--   * an employee self-approving a lead they were told to only follow up on
--   * anyone back-dating assignment metadata
CREATE OR REPLACE FUNCTION public.guard_service_request_columns()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Referral attribution: first attribution (NULL -> value) is what the public
  -- attach function does and stays open; re-pointing an existing referrer is an
  -- administrative act.
  IF OLD.referrer_user_id IS NOT NULL
     AND NEW.referrer_user_id IS DISTINCT FROM OLD.referrer_user_id
     AND NOT public.has_permission(auth.uid(), 'referrals.manage') THEN
    RAISE EXCEPTION 'referral ownership cannot be changed';
  END IF;

  -- Assignment metadata is written only through admin_assign_request().
  IF (NEW.assigned_to IS DISTINCT FROM OLD.assigned_to
      OR NEW.assigned_by IS DISTINCT FROM OLD.assigned_by
      OR NEW.assigned_at IS DISTINCT FROM OLD.assigned_at)
     AND NOT public.has_permission(auth.uid(), 'requests.assign') THEN
    RAISE EXCEPTION 'assignment can only be changed by an authorized user';
  END IF;

  -- The confirmed service value drives point payouts, so it is guarded by its
  -- own permission rather than by general update rights.
  IF (NEW.service_value IS DISTINCT FROM OLD.service_value
      OR NEW.value_confirmed_at IS DISTINCT FROM OLD.value_confirmed_at
      OR NEW.value_confirmed_by IS DISTINCT FROM OLD.value_confirmed_by)
     AND NOT public.has_permission(auth.uid(), 'requests.confirm_value') THEN
    RAISE EXCEPTION 'service value can only be confirmed by an authorized user';
  END IF;

  -- Reaching a reviewed state is an approval decision, whatever the previous
  -- state was.
  --
  -- Guarding only the transition *out of* 'new' was not enough: an employee
  -- holding requests.update could take a row still sitting at 'incomplete' —
  -- or one already 'rejected' — and write 'qualified' straight onto it, which
  -- walks around the review queue entirely. Guarding the destination closes
  -- every such path at once.
  --
  -- Entering 'new' from 'incomplete' stays open: that is the public submit
  -- path, executed with no session at all.
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status IN ('qualified','rejected')
     AND NOT public.has_permission(auth.uid(), 'requests.approve') THEN
    RAISE EXCEPTION 'only an authorized reviewer may decide a request';
  END IF;

  -- 'assigned' is written by admin_assign_request(), so either permission is a
  -- legitimate route to it; both are reserved to the administrator anyway.
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status = 'assigned'
     AND NOT (public.has_permission(auth.uid(), 'requests.assign')
              OR public.has_permission(auth.uid(), 'requests.approve')) THEN
    RAISE EXCEPTION 'only an authorized user may assign a request';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS service_requests_guard_columns ON public.service_requests;
CREATE TRIGGER service_requests_guard_columns
  BEFORE UPDATE ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_service_request_columns();

-- The UPDATE guard alone leaves the door open on the way in. The submit policy
-- inherited from the original schema is `FOR INSERT ... WITH CHECK (true)`,
-- because the public form must be able to post a lead with no session at all.
-- That same policy would let ANY signed-in user hand-craft a row with
-- referrer_user_id pointing at themselves and a service value already marked
-- confirmed — a fabricated, apparently-payable referral.
--
-- Rather than tighten the public submit path (which would break the form), the
-- privileged columns are simply neutralised on the way in for anyone who does
-- not hold the matching permission.
CREATE OR REPLACE FUNCTION public.guard_service_request_insert()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Referral attribution belongs to attach_referral_to_draft(), which resolves
  -- the owner from a public code server-side. Nobody names their own referrer.
  IF NEW.referrer_user_id IS NOT NULL
     AND NOT public.has_permission(auth.uid(), 'referrals.manage') THEN
    NEW.referrer_user_id := NULL;
    NEW.referred_at := NULL;
  END IF;

  IF NOT public.has_permission(auth.uid(), 'requests.confirm_value') THEN
    NEW.service_value := NULL;
    NEW.value_confirmed_at := NULL;
    NEW.value_confirmed_by := NULL;
  END IF;

  IF NOT public.has_permission(auth.uid(), 'requests.assign') THEN
    NEW.assigned_to := NULL;
    NEW.assigned_by := NULL;
    NEW.assigned_at := NULL;
  END IF;

  -- A row may only be born pending. 'incomplete' and 'new' are the two states
  -- the public draft/submit RPCs create; anything further along is a review
  -- outcome and cannot be claimed at creation time.
  IF NEW.status IS DISTINCT FROM 'incomplete'
     AND NEW.status IS DISTINCT FROM 'new'
     AND NOT public.has_permission(auth.uid(), 'requests.approve') THEN
    NEW.status := 'new';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS service_requests_guard_insert ON public.service_requests;
CREATE TRIGGER service_requests_guard_insert
  BEFORE INSERT ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_service_request_insert();

-- 4) Align the review RPCs with the permission layer --------------------------
-- Same signatures and same behaviour as before; the authorization test moves
-- from has_role('admin') to the approval permission so a manager can review
-- without being handed full admin.
CREATE OR REPLACE FUNCTION public.admin_approve_service_request(_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'requests.approve') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  UPDATE public.service_requests
     SET status = 'qualified', reviewed_at = now(), reviewed_by = auth.uid(),
         rejection_reason = NULL
   WHERE id = _id AND status = 'new';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'request is not pending review';
  END IF;

  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (_id, 'approved', 'اعتماد الطلب', auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reject_service_request(_id uuid, _reason text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'requests.approve') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF coalesce(trim(_reason), '') = '' THEN
    RAISE EXCEPTION 'rejection reason is required';
  END IF;

  UPDATE public.service_requests
     SET status = 'rejected', rejection_reason = trim(_reason),
         reviewed_at = now(), reviewed_by = auth.uid()
   WHERE id = _id AND status = 'new';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'request is not pending review';
  END IF;

  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (_id, 'rejected', 'رفض الطلب: ' || trim(_reason), auth.uid());
END;
$$;

-- 5) Action log visibility ----------------------------------------------------
DROP POLICY IF EXISTS "admins read request actions" ON public.service_request_actions;
CREATE POLICY "permitted staff read request actions"
  ON public.service_request_actions FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'requests.read_all'));

DROP POLICY IF EXISTS "admins log own actions" ON public.service_request_actions;
CREATE POLICY "permitted staff log own actions"
  ON public.service_request_actions FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission(auth.uid(), 'requests.update')
    AND performed_by = auth.uid()
  );

-- 6) Content tables follow the permission layer too ---------------------------
DROP POLICY IF EXISTS "admins read all articles" ON public.articles;
CREATE POLICY "content managers read all articles" ON public.articles
  FOR SELECT TO authenticated USING (public.has_permission(auth.uid(), 'content.manage'));
DROP POLICY IF EXISTS "admins insert articles" ON public.articles;
CREATE POLICY "content managers insert articles" ON public.articles
  FOR INSERT TO authenticated WITH CHECK (public.has_permission(auth.uid(), 'content.manage'));
DROP POLICY IF EXISTS "admins update articles" ON public.articles;
CREATE POLICY "content managers update articles" ON public.articles
  FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'content.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'content.manage'));
DROP POLICY IF EXISTS "admins delete articles" ON public.articles;
CREATE POLICY "content managers delete articles" ON public.articles
  FOR DELETE TO authenticated USING (public.has_permission(auth.uid(), 'content.manage'));

-- 7) Staff directory ----------------------------------------------------------
-- Extends the existing admin_list_users() with the role list and referral state
-- the new team screen needs, and moves its gate onto users.read so a manager
-- can see the team without full admin.
-- CREATE OR REPLACE cannot change a function's OUT-parameter shape (it is
-- adding three return columns here), so the old signature must be dropped
-- first or PostgreSQL rejects the whole migration.
DROP FUNCTION IF EXISTS public.admin_list_users();
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  user_id uuid,
  email text,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_admin boolean,
  roles text[],
  referral_code text,
  referral_enabled boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, auth AS $$
  SELECT
    u.id,
    u.email::text,
    COALESCE(
      NULLIF(u.raw_user_meta_data ->> 'full_name', ''),
      NULLIF(u.raw_user_meta_data ->> 'name', ''),
      split_part(u.email::text, '@', 1)
    ),
    u.created_at,
    u.last_sign_in_at,
    EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = u.id AND r.role = 'admin'),
    COALESCE(
      ARRAY(SELECT r.role::text FROM public.user_roles r WHERE r.user_id = u.id ORDER BY r.role::text),
      '{}'::text[]
    ),
    sp.referral_code,
    COALESCE(sp.referral_enabled, false)
  FROM auth.users u
  LEFT JOIN public.staff_profiles sp ON sp.user_id = u.id
  WHERE public.has_permission(auth.uid(), 'users.read')
  ORDER BY u.created_at ASC;
$$;
REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

-- 8) Bootstrap ----------------------------------------------------------------
-- Guarantee the owner account keeps working after the gate moves from
-- has_role('admin') to has_permission(...): admin already holds every
-- permission via the seed in the previous migration, so nothing else is needed.
-- This is only a safety net in case the role row was never created.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE lower(email) = lower('elmadnim@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;
