-- 1) Internal trigger-only helpers must not be callable through the API.
REVOKE ALL ON FUNCTION public.guard_role_permissions() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_service_request_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_service_request_insert() FROM PUBLIC, anon, authenticated;

-- 2) site_settings: explicit public allow-list instead of blanket read access.
ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;

UPDATE public.site_settings
   SET is_public = true
 WHERE key IN ('phone','email','whatsapp','instagram','twitter','linkedin','youtube');

DROP POLICY IF EXISTS "public reads site settings" ON public.site_settings;

CREATE POLICY "public reads public site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (is_public = true);

CREATE POLICY "settings managers read all site settings"
  ON public.site_settings FOR SELECT
  TO authenticated
  USING (public.has_permission(auth.uid(), 'settings.manage'));

CREATE OR REPLACE FUNCTION public.get_site_settings()
 RETURNS TABLE(key text, value text, label text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT s.key, s.value, s.label
  FROM public.site_settings s
  WHERE s.is_public = true
     OR public.has_permission(auth.uid(), 'settings.manage')
  ORDER BY s.key;
$function$;