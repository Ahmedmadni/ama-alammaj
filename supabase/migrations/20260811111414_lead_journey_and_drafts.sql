-- Smart service journey: situation tracking + incomplete (draft) lead capture.
-- Additive only: no existing column, policy, or row is dropped.

-- ---------------------------------------------------------------------------
-- 1) Journey / draft columns on the existing leads table
-- ---------------------------------------------------------------------------
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS situation text,
  ADD COLUMN IF NOT EXISTS current_step text,
  ADD COLUMN IF NOT EXISTS last_activity_at timestamptz NOT NULL DEFAULT now(),
  -- Opaque per-visitor draft handle. It is the ONLY thing that lets an
  -- anonymous visitor reach their own unfinished row (see the function below);
  -- it is never exposed in any public read path.
  ADD COLUMN IF NOT EXISTS draft_token uuid;

CREATE UNIQUE INDEX IF NOT EXISTS service_requests_draft_token_key
  ON public.service_requests (draft_token) WHERE draft_token IS NOT NULL;

CREATE INDEX IF NOT EXISTS service_requests_status_activity_idx
  ON public.service_requests (status, last_activity_at DESC);

-- ---------------------------------------------------------------------------
-- 2) Draft upsert for anonymous visitors
-- ---------------------------------------------------------------------------
-- Anonymous visitors must be able to update THEIR OWN unfinished lead without
-- being granted UPDATE on the table (which would let anyone edit any row).
-- This SECURITY DEFINER function is the entire write surface: it only ever
-- touches a row matching the caller's own draft_token, and it refuses to touch
-- a row that has already been submitted (status <> 'incomplete'), so a guessed
-- token can never alter or overwrite a real submitted request.
CREATE OR REPLACE FUNCTION public.save_lead_draft(
  _token uuid,
  _name text,
  _phone text,
  _email text,
  _company text,
  _service text,
  _situation text,
  _message text,
  _source text,
  _step text
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _existing_id uuid;
  _existing_status text;
BEGIN
  -- Never persist a nameless, contactless record: an identifier is required.
  IF coalesce(trim(_name), '') = ''
     AND coalesce(trim(_phone), '') = ''
     AND coalesce(trim(_email), '') = '' THEN
    RETURN NULL;
  END IF;
  IF _token IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id, status INTO _existing_id, _existing_status
  FROM public.service_requests
  WHERE draft_token = _token;

  IF _existing_id IS NULL THEN
    INSERT INTO public.service_requests
      (name, phone, email, company, service, situation, message, source,
       current_step, status, draft_token, last_activity_at)
    VALUES
      (coalesce(nullif(trim(_name), ''), 'زائر'), coalesce(_phone, ''), nullif(trim(_email), ''),
       nullif(trim(_company), ''), coalesce(nullif(trim(_service), ''), 'غير محدد'),
       nullif(trim(_situation), ''), nullif(trim(_message), ''),
       coalesce(nullif(trim(_source), ''), 'unknown'),
       _step, 'incomplete', _token, now())
    RETURNING id INTO _existing_id;
    RETURN _existing_id;
  END IF;

  -- Already submitted (or manually progressed by staff): leave it untouched.
  IF _existing_status IS DISTINCT FROM 'incomplete' THEN
    RETURN _existing_id;
  END IF;

  UPDATE public.service_requests SET
    name = coalesce(nullif(trim(_name), ''), name),
    phone = coalesce(nullif(trim(_phone), ''), phone),
    email = coalesce(nullif(trim(_email), ''), email),
    company = coalesce(nullif(trim(_company), ''), company),
    service = coalesce(nullif(trim(_service), ''), service),
    situation = coalesce(nullif(trim(_situation), ''), situation),
    message = coalesce(nullif(trim(_message), ''), message),
    current_step = coalesce(_step, current_step),
    last_activity_at = now()
  WHERE id = _existing_id;

  RETURN _existing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_lead_draft(uuid, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_lead_draft(uuid, text, text, text, text, text, text, text, text, text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Promote a draft to a real submission
-- ---------------------------------------------------------------------------
-- Same token rule: only an 'incomplete' row owned by this token is promoted,
-- so submitting can never hijack or overwrite somebody else's request.
CREATE OR REPLACE FUNCTION public.submit_lead_draft(
  _token uuid,
  _name text,
  _phone text,
  _email text,
  _company text,
  _service text,
  _situation text,
  _stage text,
  _budget text,
  _message text,
  _source text
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _id uuid;
BEGIN
  IF _token IS NOT NULL THEN
    SELECT id INTO _id FROM public.service_requests
    WHERE draft_token = _token AND status = 'incomplete';
  END IF;

  IF _id IS NULL THEN
    INSERT INTO public.service_requests
      (name, phone, email, company, service, situation, stage, budget, message,
       source, status, current_step, draft_token, last_activity_at)
    VALUES
      (_name, _phone, nullif(trim(_email), ''), nullif(trim(_company), ''), _service,
       nullif(trim(_situation), ''), nullif(trim(_stage), ''), nullif(trim(_budget), ''),
       nullif(trim(_message), ''), coalesce(nullif(trim(_source), ''), 'direct-request'),
       'new', 'submitted', _token, now())
    RETURNING id INTO _id;
    RETURN _id;
  END IF;

  UPDATE public.service_requests SET
    name = _name,
    phone = _phone,
    email = nullif(trim(_email), ''),
    company = nullif(trim(_company), ''),
    service = _service,
    situation = coalesce(nullif(trim(_situation), ''), situation),
    stage = nullif(trim(_stage), ''),
    budget = nullif(trim(_budget), ''),
    message = nullif(trim(_message), ''),
    status = 'new',
    current_step = 'submitted',
    last_activity_at = now()
  WHERE id = _id;

  RETURN _id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text) TO anon, authenticated;
