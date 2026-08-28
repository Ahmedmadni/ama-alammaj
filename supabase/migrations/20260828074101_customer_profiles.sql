-- Customer profile: the minimal identity/contact record required from a
-- customer account after their first successful authentication, so the
-- onboarding flow has something real to check/persist. Additive, forward-
-- only: no existing table, column, or row is touched. staff_profiles (see
-- 20260817100200_referrals_and_assignment.sql) is a distinct concept for
-- internal staff (referral codes) and is not reused here — this is the
-- public customer's own identity record, one per auth user.
--
-- Fields mirror the identity/contact fields already collected in
-- service_requests (name, phone, company) — the fields this project already
-- treats as "what identifies/lets us contact a customer" — rather than
-- inventing a new set of marketing fields.
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name  text,
  phone      text,
  company    text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS customer_profiles_set_updated_at ON public.customer_profiles;
CREATE TRIGGER customer_profiles_set_updated_at
  BEFORE UPDATE ON public.customer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT, INSERT, UPDATE ON public.customer_profiles TO authenticated;
GRANT ALL ON public.customer_profiles TO service_role;

ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;

-- A user reads/writes only their own row — never another user's, and never
-- anonymously. Admin/service-role access goes through service_role (GRANT
-- ALL above), matching the pattern used across this schema (e.g.
-- staff_profiles), so no separate admin SELECT policy is needed here: no
-- admin screen currently reads this table, and adding one later is a
-- concrete, separate decision, not something to pre-empt with a broad policy.
DROP POLICY IF EXISTS "users manage their own customer profile" ON public.customer_profiles;
CREATE POLICY "users manage their own customer profile"
  ON public.customer_profiles FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
