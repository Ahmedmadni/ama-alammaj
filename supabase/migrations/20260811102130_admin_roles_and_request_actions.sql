-- Admin provisioning, role management RLS, and the service-request action log.
-- Purely additive: no existing table, role, or user is dropped or reset.

-- ---------------------------------------------------------------------------
-- 1) Primary administrator provisioning (server-side, by email)
-- ---------------------------------------------------------------------------
-- Grants admin to the owner account if it already exists in auth.users.
-- This is an authorization fact stored in the database, never a frontend check.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE lower(email) = lower('elmadnim@gmail.com')
ON CONFLICT (user_id, role) DO NOTHING;

-- If that same account is created later, grant admin at creation time.
-- NOTE: this is scoped to ONE explicit address; it is NOT a revival of
-- "first registered user becomes admin". Every other new user stays 'user'.
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF lower(NEW.email) = lower('elmadnim@gmail.com') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user_role() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) Role management RLS — admins may read and manage everyone's roles
-- ---------------------------------------------------------------------------
-- Previously only "users read own roles" existed, so the users/permissions
-- screen had no way to list roles. These policies close that gap.
DROP POLICY IF EXISTS "admins read all roles" ON public.user_roles;
CREATE POLICY "admins read all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins grant roles" ON public.user_roles;
CREATE POLICY "admins grant roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- An admin may revoke roles, but never their own admin role (prevents an
-- admin from accidentally locking the whole team out of the dashboard).
DROP POLICY IF EXISTS "admins revoke roles" ON public.user_roles;
CREATE POLICY "admins revoke roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    AND NOT (user_id = auth.uid() AND role = 'admin')
  );

GRANT INSERT, DELETE ON public.user_roles TO authenticated;

-- ---------------------------------------------------------------------------
-- 3) Admin-readable user directory
-- ---------------------------------------------------------------------------
-- auth.users is not directly selectable by the `authenticated` role, so the
-- users screen reads through this SECURITY DEFINER function, which enforces
-- the admin check itself and exposes only non-sensitive columns.
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
  user_id uuid,
  email text,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  is_admin boolean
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
    EXISTS (
      SELECT 1 FROM public.user_roles r
      WHERE r.user_id = u.id AND r.role = 'admin'
    )
  FROM auth.users u
  WHERE public.has_role(auth.uid(), 'admin')
  ORDER BY u.created_at ASC;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_list_users() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;

-- ---------------------------------------------------------------------------
-- 4) Service request action log (سجل الإجراءات)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_request_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  description text,
  -- Identity is taken from the session by DEFAULT auth.uid() and pinned by the
  -- RLS WITH CHECK below, so a client cannot attribute an action to someone else.
  performed_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET DEFAULT,
  performed_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.service_request_actions TO authenticated;
GRANT ALL ON public.service_request_actions TO service_role;

ALTER TABLE public.service_request_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins read request actions" ON public.service_request_actions;
CREATE POLICY "admins read request actions"
  ON public.service_request_actions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- performed_by MUST equal the authenticated user: no impersonation.
DROP POLICY IF EXISTS "admins log own actions" ON public.service_request_actions;
CREATE POLICY "admins log own actions"
  ON public.service_request_actions FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND performed_by = auth.uid());

CREATE INDEX IF NOT EXISTS service_request_actions_request_idx
  ON public.service_request_actions (request_id, created_at DESC);
