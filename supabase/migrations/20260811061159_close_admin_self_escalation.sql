-- Close the privilege-escalation hole: new users must never be auto-granted
-- admin. Admins are now provisioned manually (see comment below) since
-- public self-registration has been removed from the app.
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

-- To grant the first/owner admin account, run manually in the Supabase SQL
-- editor after creating the user (e.g. via Supabase Auth dashboard):
--   INSERT INTO public.user_roles (user_id, role)
--   VALUES ('<auth.users.id>', 'admin')
--   ON CONFLICT (user_id, role) DO NOTHING;
