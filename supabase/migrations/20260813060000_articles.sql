-- المدوّنة / المقالات — نظام محتوى تقني كامل، بلا محتوى فعلي بعد.
-- إضافية بالكامل: لا تُعدَّل أي جداول أو سياسات قائمة.

CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  cover_image text,
  category text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.articles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

-- الزائر يقرأ المقالات المنشورة فقط؛ كل الكتابة للمشرفين وحدهم (نفس نمط
-- services/testimonials/projects عبر has_role()).
DROP POLICY IF EXISTS "public reads published articles" ON public.articles;
CREATE POLICY "public reads published articles"
  ON public.articles FOR SELECT TO anon, authenticated USING (published = true);

DROP POLICY IF EXISTS "admins read all articles" ON public.articles;
CREATE POLICY "admins read all articles"
  ON public.articles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins insert articles" ON public.articles;
CREATE POLICY "admins insert articles"
  ON public.articles FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins update articles" ON public.articles;
CREATE POLICY "admins update articles"
  ON public.articles FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins delete articles" ON public.articles;
CREATE POLICY "admins delete articles"
  ON public.articles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- updated_at يبقى محدَّثًا تلقائيًا (يعيد استخدام المُساعد القائم).
DROP TRIGGER IF EXISTS articles_set_updated_at ON public.articles;
CREATE TRIGGER articles_set_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- published_at يُملأ تلقائيًا أول مرة يُنشر فيها المقال، ويبقى ثابتًا بعد ذلك
-- (حتى لو أُخفي المقال ثم أُعيد نشره) — يعكس "أول نشر" بشكل متسق دون أن يمنع
-- تحديده يدويًا (مثل جدولة/تأريخ نشر) من واجهة الإدارة.
CREATE OR REPLACE FUNCTION public.set_article_published_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.published = true AND NEW.published_at IS NULL THEN
    NEW.published_at = now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_article_published_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS articles_set_published_at ON public.articles;
CREATE TRIGGER articles_set_published_at
  BEFORE INSERT OR UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.set_article_published_at();

-- فهارس القراءة العامة (المدوّنة/الخريطة) والإدارة.
CREATE INDEX IF NOT EXISTS articles_published_order_idx
  ON public.articles (published, published_at DESC);
CREATE INDEX IF NOT EXISTS articles_category_idx ON public.articles (category);
