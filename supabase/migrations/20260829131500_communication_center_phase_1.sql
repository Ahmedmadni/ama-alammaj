-- Communication Center Phase 1
-- SOURCE CONTROL ONLY: do not apply automatically to production.
-- Additive schema for communication permissions, delivery history, and a future outbox.

-- 1) Dedicated communication permissions ------------------------------------
INSERT INTO public.permissions (key, label, category, description) VALUES
  ('communications.read', 'عرض مركز التواصل', 'communications', 'قراءة سجل التواصل وحالات التسليم'),
  ('communications.send', 'إرسال رسائل العملاء', 'communications', 'إرسال رسائل تشغيلية يدوية للعملاء'),
  ('communications.manage', 'إدارة مركز التواصل', 'communications', 'إدارة القوالب والأتمتة وإعدادات القنوات')
ON CONFLICT (key) DO UPDATE
  SET label = EXCLUDED.label,
      category = EXCLUDED.category,
      description = EXCLUDED.description;

INSERT INTO public.role_permissions (role, permission_key)
SELECT 'admin'::public.app_role, key
FROM public.permissions
WHERE key IN ('communications.read', 'communications.send', 'communications.manage')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role, permission_key) VALUES
  ('manager', 'communications.read'),
  ('manager', 'communications.send'),
  ('support', 'communications.read'),
  ('support', 'communications.send'),
  ('employee', 'communications.read'),
  ('employee', 'communications.send')
ON CONFLICT DO NOTHING;

-- 2) Immutable communication history -----------------------------------------
CREATE TABLE IF NOT EXISTS public.communication_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES public.service_requests(id) ON DELETE SET NULL,
  customer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  channel text NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  direction text NOT NULL DEFAULT 'outbound' CHECK (direction IN ('outbound', 'inbound', 'system')),
  message_type text NOT NULL CHECK (message_type IN ('manual', 'automatic')),
  event_key text,
  template_key text,
  recipient text NOT NULL,
  subject text,
  body_preview text,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'sent', 'delivered', 'failed', 'suppressed', 'provider_not_configured')),
  provider text NOT NULL,
  provider_message_id text,
  idempotency_key text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  error_code text,
  error_message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT automatic_message_requires_idempotency
    CHECK (message_type <> 'automatic' OR idempotency_key IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS communication_messages_idempotency_key_uq
  ON public.communication_messages (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS communication_messages_request_idx
  ON public.communication_messages (request_id, created_at DESC);

CREATE INDEX IF NOT EXISTS communication_messages_customer_idx
  ON public.communication_messages (customer_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS communication_messages_status_idx
  ON public.communication_messages (status, created_at DESC);

-- 3) Transactional event outbox ----------------------------------------------
CREATE TABLE IF NOT EXISTS public.communication_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL,
  request_id uuid REFERENCES public.service_requests(id) ON DELETE SET NULL,
  customer_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  channels text[] NOT NULL DEFAULT ARRAY['email']::text[],
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  idempotency_key text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  available_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  last_error text,
  CONSTRAINT communication_outbox_channels_valid
    CHECK (channels <@ ARRAY['email', 'whatsapp']::text[] AND cardinality(channels) > 0)
);

CREATE INDEX IF NOT EXISTS communication_outbox_pending_idx
  ON public.communication_outbox (status, available_at, created_at)
  WHERE status IN ('queued', 'failed');

-- 4) Grants and RLS ------------------------------------------------------------
GRANT SELECT, INSERT ON public.communication_messages TO authenticated;
GRANT ALL ON public.communication_messages TO service_role;
GRANT SELECT ON public.communication_outbox TO authenticated;
GRANT ALL ON public.communication_outbox TO service_role;

ALTER TABLE public.communication_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_outbox ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "permitted staff read communication messages" ON public.communication_messages;
CREATE POLICY "permitted staff read communication messages"
  ON public.communication_messages FOR SELECT TO authenticated
  USING (
    public.has_permission(auth.uid(), 'communications.read')
    AND (
      public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'manager')
      OR public.has_role(auth.uid(), 'support')
      OR created_by = auth.uid()
      OR EXISTS (
        SELECT 1
        FROM public.service_requests sr
        WHERE sr.id = communication_messages.request_id
          AND sr.assigned_to = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "permitted staff create communication messages" ON public.communication_messages;
CREATE POLICY "permitted staff create communication messages"
  ON public.communication_messages FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission(auth.uid(), 'communications.send')
    AND created_by = auth.uid()
    AND direction = 'outbound'
    AND message_type = 'manual'
    AND (
      public.has_role(auth.uid(), 'admin')
      OR public.has_role(auth.uid(), 'manager')
      OR public.has_role(auth.uid(), 'support')
      OR (
        request_id IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.service_requests sr
          WHERE sr.id = communication_messages.request_id
            AND sr.assigned_to = auth.uid()
        )
      )
    )
  );

DROP POLICY IF EXISTS "communication managers read outbox" ON public.communication_outbox;
CREATE POLICY "communication managers read outbox"
  ON public.communication_outbox FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'communications.manage'));

-- Deliberately no authenticated UPDATE/DELETE policy for delivery history or outbox.
-- Provider workers use service_role/server-side credentials; client UI cannot forge delivery states.
