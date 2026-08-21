CREATE TABLE IF NOT EXISTS public.site_settings (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key        text NOT NULL UNIQUE,
  value      text NOT NULL DEFAULT '',
  label      text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT ALL ON public.site_settings TO service_role;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public reads site settings" ON public.site_settings;
CREATE POLICY "public reads site settings"
  ON public.site_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "settings managers insert site settings" ON public.site_settings;
CREATE POLICY "settings managers insert site settings"
  ON public.site_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));

DROP POLICY IF EXISTS "settings managers update site settings" ON public.site_settings;
CREATE POLICY "settings managers update site settings"
  ON public.site_settings FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'settings.manage'));

DROP TRIGGER IF EXISTS site_settings_set_updated_at ON public.site_settings;
CREATE TRIGGER site_settings_set_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.site_settings (key, value, label) VALUES
  ('phone',     '+966 50 000 0000',    'رقم الهاتف'),
  ('email',     'info@alammaj.com.sa', 'البريد الإلكتروني'),
  ('whatsapp',  '966500000000',        'رقم واتساب (أرقام فقط، مع رمز الدولة)'),
  ('instagram', '',                    'رابط إنستغرام'),
  ('twitter',   '',                    'رابط X (تويتر)'),
  ('linkedin',  '',                    'رابط لينكدإن'),
  ('youtube',   '',                    'رابط يوتيوب')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.get_site_settings()
RETURNS TABLE (key text, value text, label text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT key, value, label FROM public.site_settings ORDER BY key;
$$;
REVOKE ALL ON FUNCTION public.get_site_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_site_settings() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.update_site_setting(_key text, _value text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_permission(auth.uid(), 'settings.manage') THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  INSERT INTO public.site_settings (key, value, updated_by, updated_at)
  VALUES (_key, coalesce(_value, ''), auth.uid(), now())
  ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value,
        updated_by = auth.uid(),
        updated_at = now();
END;
$$;
REVOKE ALL ON FUNCTION public.update_site_setting(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_site_setting(text, text) TO authenticated;