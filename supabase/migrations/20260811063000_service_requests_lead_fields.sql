-- Lead/customer management fields for service_requests.
-- Purely additive; existing RLS (admin-only read/update/delete, anon insert)
-- and existing anonymous submissions are unaffected. No new "customers" table:
-- the Customers admin view is a managed view over service_requests.

ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'website',
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Keep updated_at fresh on every change (reuses the existing helper).
DROP TRIGGER IF EXISTS service_requests_set_updated_at ON public.service_requests;
CREATE TRIGGER service_requests_set_updated_at
  BEFORE UPDATE ON public.service_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helpful indexes for the admin list (status filter + newest-first ordering).
CREATE INDEX IF NOT EXISTS service_requests_status_idx ON public.service_requests (status);
CREATE INDEX IF NOT EXISTS service_requests_created_at_idx ON public.service_requests (created_at DESC);
