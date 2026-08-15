-- Lead Review Queue: review fields, audit retention, closed direct insert, admin-only RPCs.

ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid;

-- Audit rows must survive deletion of their request.
ALTER TABLE public.service_request_actions ALTER COLUMN request_id DROP NOT NULL;
ALTER TABLE public.service_request_actions DROP CONSTRAINT service_request_actions_request_id_fkey;
ALTER TABLE public.service_request_actions
  ADD CONSTRAINT service_request_actions_request_id_fkey
  FOREIGN KEY (request_id) REFERENCES public.service_requests(id) ON DELETE SET NULL;

-- Close the direct INSERT bypass: the public path goes through the
-- SECURITY DEFINER functions save_lead_draft / submit_lead_draft only.
DROP POLICY IF EXISTS "anyone can submit a service request" ON public.service_requests;
REVOKE ALL ON public.service_requests FROM anon;
REVOKE ALL ON public.service_request_actions FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_requests TO authenticated;
GRANT ALL ON public.service_requests TO service_role;
GRANT SELECT, INSERT ON public.service_request_actions TO authenticated;
GRANT ALL ON public.service_request_actions TO service_role;

CREATE OR REPLACE FUNCTION public.admin_approve_service_request(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _n text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  UPDATE public.service_requests
     SET status = 'qualified', reviewed_at = now(), reviewed_by = auth.uid(),
         rejection_reason = NULL
   WHERE id = _id AND status = 'new'
  RETURNING name INTO _n;
  IF _n IS NULL THEN
    RAISE EXCEPTION 'request is not pending review';
  END IF;
  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (_id, 'approved', 'اعتماد الطلب ونقله إلى مسار العملاء', auth.uid());
END; $$;

CREATE OR REPLACE FUNCTION public.admin_reject_service_request(_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _n text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF coalesce(trim(_reason), '') = '' THEN
    RAISE EXCEPTION 'rejection reason is required';
  END IF;
  UPDATE public.service_requests
     SET status = 'rejected', rejection_reason = trim(_reason),
         reviewed_at = now(), reviewed_by = auth.uid()
   WHERE id = _id AND status = 'new'
  RETURNING name INTO _n;
  IF _n IS NULL THEN
    RAISE EXCEPTION 'request is not pending review';
  END IF;
  INSERT INTO public.service_request_actions (request_id, action_type, description, performed_by)
  VALUES (_id, 'rejected', 'رفض الطلب — السبب: ' || trim(_reason), auth.uid());
END; $$;

CREATE OR REPLACE FUNCTION public.admin_delete_service_request(_id uuid, _reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _r public.service_requests%ROWTYPE;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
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

REVOKE ALL ON FUNCTION public.admin_approve_service_request(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_reject_service_request(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_delete_service_request(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_approve_service_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reject_service_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_service_request(uuid, text) TO authenticated;