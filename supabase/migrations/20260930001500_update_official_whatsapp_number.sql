-- Final WhatsApp contact number
-- SOURCE CONTROL ONLY: execute manually with the final migration batch.

INSERT INTO public.site_settings (key, value, label)
VALUES ('whatsapp', '966560409811', 'رقم واتساب (أرقام فقط، مع رمز الدولة)')
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  label = EXCLUDED.label,
  updated_at = now();
