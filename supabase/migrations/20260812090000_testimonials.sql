-- آراء العملاء — نقل البيانات من ملف ثابت إلى جدول تديره لوحة التحكم.
--
-- لماذا هذه الهجرة ضرورية: الآراء كانت مكتوبة داخل الشيفرة
-- (src/data/testimonials.ts) فلا يمكن للإدارة إضافتها أو تعديلها أو إخفاؤها
-- دون تعديل الكود ونشر إصدار جديد.
--
-- إضافية بالكامل: لا تحذف أي جدول أو عمود أو صف قائم.
--
-- is_temporary يوثّق أن الرأي نموذج توضيحي وليس شهادة عميل موثّقة. الآراء
-- الخمسة الحالية تُنقل كما هي مع الإبقاء على تصنيفها المؤقت، ولا يجوز
-- ترقيتها إلى "موثّقة" إلا يدويًا من الإدارة بعد التحقق الفعلي.

CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL,
  client_role text NOT NULL DEFAULT '',
  quote text NOT NULL,
  service text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  -- true = نموذج توضيحي مؤقت، false = شهادة عميل حقيقية تم التحقق منها
  is_temporary boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.testimonials TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.testimonials TO authenticated;
GRANT ALL ON public.testimonials TO service_role;

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

-- الزائر يقرأ النشط فقط؛ كل الكتابة للمشرفين وحدهم.
DROP POLICY IF EXISTS "public reads active testimonials" ON public.testimonials;
CREATE POLICY "public reads active testimonials"
  ON public.testimonials FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "admins read all testimonials" ON public.testimonials;
CREATE POLICY "admins read all testimonials"
  ON public.testimonials FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins insert testimonials" ON public.testimonials;
CREATE POLICY "admins insert testimonials"
  ON public.testimonials FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins update testimonials" ON public.testimonials;
CREATE POLICY "admins update testimonials"
  ON public.testimonials FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins delete testimonials" ON public.testimonials;
CREATE POLICY "admins delete testimonials"
  ON public.testimonials FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS testimonials_set_updated_at ON public.testimonials;
CREATE TRIGGER testimonials_set_updated_at
  BEFORE UPDATE ON public.testimonials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS testimonials_active_order_idx
  ON public.testimonials (is_active, sort_order);

-- نقل الآراء التوضيحية الخمسة القائمة كما هي (مؤقتة، لا شهادات موثّقة).
-- التنفيذ مرة واحدة فقط: لا يعيد الإدراج إذا كان الجدول يحوي بيانات.
INSERT INTO public.testimonials (client_name, client_role, quote, service, is_temporary, sort_order)
SELECT * FROM (VALUES
  ('خالد العتيبي','مؤسس متجر إلكتروني','ساعدني فريق شركة العماج AMA على ترتيب أولويات المشروع قبل الإنفاق، وانطلق المتجر بتجربة استخدام واضحة ونتائج ملموسة.','الحلول الرقمية',true,10),
  ('عبدالله الشمري','مدير تشغيل منشأة خدمية','التنظيم الذي وضعوه للعمليات وفّر علينا وقتًا كبيرًا، وأصبحت متابعة المهام والفريق أسهل بكثير.','دعم التنظيم والتشغيل',true,20),
  ('سعود القحطاني','رائد أعمال','من الهوية إلى الموقع إلى خطة التسويق، تعاملت مع جهة واحدة فقط ووصلت النتيجة في الوقت المتفق عليه.','حلول الشركات الناشئة',true,30),
  ('ماجد الدوسري','شريك في شركة ناشئة','ترشيح الأنظمة المناسبة والتدريب عليها كان نقطة التحول، توقفنا عن العمل بالملفات وبدأنا نقيس أداءنا فعليًا.','البرامج والأنظمة',true,40),
  ('فهد الحربي','مدير تسويق','خطة واضحة وأرقام نتابعها شهريًا، تحسّن العائد من الحملات بعد إعادة ترتيب القنوات والرسائل.','حلول التسويق والنمو',true,50)
) AS seed(client_name, client_role, quote, service, is_temporary, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM public.testimonials);
