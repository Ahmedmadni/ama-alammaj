-- Communication Center Phase 3 — WhatsApp delivery receipts + channel preferences
-- SOURCE CONTROL ONLY: do not apply automatically to production.
-- Additive/forward-only. Execute manually in Supabase SQL Editor after code is merged.

-- 1) Extend communication message lifecycle ----------------------------------
ALTER TABLE public.communication_messages
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

ALTER TABLE public.communication_messages
  DROP CONSTRAINT IF EXISTS communication_messages_status_check;

ALTER TABLE public.communication_messages
  ADD CONSTRAINT communication_messages_status_check
  CHECK (
    status IN (
      'queued',
      'sent',
      'delivered',
      'read',
      'failed',
      'suppressed',
      'provider_not_configured'
    )
  );

ALTER TABLE public.communication_messages
  DROP CONSTRAINT IF EXISTS communication_messages_message_type_check;

ALTER TABLE public.communication_messages
  ADD CONSTRAINT communication_messages_message_type_check
  CHECK (message_type IN ('manual', 'automatic', 'inbound'));

-- 2) Channel preferences / opt-out --------------------------------------------
CREATE TABLE IF NOT EXISTS public.communication_channel_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel text NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  recipient text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  source text NOT NULL DEFAULT 'system',
  opted_out_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT communication_channel_preferences_channel_recipient_uq
    UNIQUE (channel, recipient)
);

CREATE INDEX IF NOT EXISTS communication_channel_preferences_channel_idx
  ON public.communication_channel_preferences (channel, is_enabled, updated_at DESC);

GRANT SELECT ON public.communication_channel_preferences TO authenticated;
GRANT ALL ON public.communication_channel_preferences TO service_role;

ALTER TABLE public.communication_channel_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "communication managers read channel preferences"
  ON public.communication_channel_preferences;

CREATE POLICY "communication managers read channel preferences"
  ON public.communication_channel_preferences
  FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'communications.manage'));

-- Writes deliberately remain service_role/server-only so a browser cannot
-- forge opt-in/opt-out state or delivery receipts.
