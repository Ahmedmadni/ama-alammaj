ALTER TABLE public.testimonials
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS gender text CHECK (gender IN ('male', 'female'));

DROP POLICY IF EXISTS "admins read all testimonials" ON public.testimonials;
CREATE POLICY "catalog managers read all testimonials"
  ON public.testimonials FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'catalog.manage'));

DROP POLICY IF EXISTS "admins insert testimonials" ON public.testimonials;
CREATE POLICY "catalog managers insert testimonials"
  ON public.testimonials FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'catalog.manage'));

DROP POLICY IF EXISTS "admins update testimonials" ON public.testimonials;
CREATE POLICY "catalog managers update testimonials"
  ON public.testimonials FOR UPDATE TO authenticated
  USING (public.has_permission(auth.uid(), 'catalog.manage'))
  WITH CHECK (public.has_permission(auth.uid(), 'catalog.manage'));

DROP POLICY IF EXISTS "admins delete testimonials" ON public.testimonials;
CREATE POLICY "catalog managers delete testimonials"
  ON public.testimonials FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'catalog.manage'));

DROP POLICY IF EXISTS "public reads testimonial avatars" ON storage.objects;
CREATE POLICY "public reads testimonial avatars"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'testimonial-avatars');

DROP POLICY IF EXISTS "catalog managers upload testimonial avatars" ON storage.objects;
CREATE POLICY "catalog managers upload testimonial avatars"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'testimonial-avatars'
    AND public.has_permission(auth.uid(), 'catalog.manage')
  );

DROP POLICY IF EXISTS "catalog managers update testimonial avatars" ON storage.objects;
CREATE POLICY "catalog managers update testimonial avatars"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'testimonial-avatars'
    AND public.has_permission(auth.uid(), 'catalog.manage')
  );

DROP POLICY IF EXISTS "catalog managers delete testimonial avatars" ON storage.objects;
CREATE POLICY "catalog managers delete testimonial avatars"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'testimonial-avatars'
    AND public.has_permission(auth.uid(), 'catalog.manage')
  );