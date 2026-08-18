-- ---------------------------------------------------------------------------
-- شهادات العملاء — صورة العميل: رابط يُدخل يدويًا أو رُفع مباشرة إلى تخزين
-- Supabase، مع جنس اختياري يحدد الفيكتور الافتراضي عند غياب الصورة.
--
-- إضافية بالكامل: لا تحذف أو تعدّل أي عمود أو صف قائم.
-- ---------------------------------------------------------------------------

ALTER TABLE public.testimonials
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS gender text CHECK (gender IN ('male', 'female'));

-- 1) مواءمة صلاحيات الكتابة مع طبقة الصلاحيات ---------------------------------
-- كانت هذه السياسات لا تزال على has_role(...,'admin') من قبل إدخال طبقة
-- الصلاحيات (roles.manage/has_permission)، بخلاف articles التي هُوجرت في
-- 20260817100400. بدونها يملك من يحمل catalog.manage (كمانجر) صلاحية رفع صورة
-- إلى التخزين أدناه لكنه يُرفض عند حفظ الصف نفسه — تعارض مباشر يكسر الميزة
-- لأي دور غير admin.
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

-- 2) تخزين صور العملاء --------------------------------------------------------
-- Bucket عام للقراءة (الصور تُعرض للزائر في الموقع العام)، والكتابة محصورة
-- بمن يملك catalog.manage — نفس الصلاحية التي تحكم صف الشهادة نفسه.
INSERT INTO storage.buckets (id, name, public)
VALUES ('testimonial-avatars', 'testimonial-avatars', true)
ON CONFLICT (id) DO NOTHING;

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
