-- استبدال أرقام التواصل النائبة برقم الجوال المعتمد.
INSERT INTO public.site_settings (key, value, label)
VALUES
  ('phone', '+966 54 668 8003', 'رقم الجوال'),
  ('whatsapp', '966546688003', 'رقم واتساب (أرقام فقط، مع رمز الدولة)')
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  label = EXCLUDED.label,
  updated_at = now();
