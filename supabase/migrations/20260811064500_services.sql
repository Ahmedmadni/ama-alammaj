-- Dynamic services catalog, managed from the admin panel.
-- Public pages read only active services; all writes are admin-only.
-- Mirrors the existing static "solutions" content so nothing regresses.

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  short_desc text NOT NULL DEFAULT '',
  intro text,
  icon text NOT NULL DEFAULT 'layers',
  image text,
  category text NOT NULL DEFAULT '',
  includes text[] NOT NULL DEFAULT '{}',
  outcomes text[] NOT NULL DEFAULT '{}',
  cta_label text,
  cta_url text,
  is_active boolean NOT NULL DEFAULT true,
  show_homepage boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.services TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public reads active services"
  ON public.services FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "admins read all services"
  ON public.services FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins insert services"
  ON public.services FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update services"
  ON public.services FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete services"
  ON public.services FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS services_set_updated_at ON public.services;
CREATE TRIGGER services_set_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS services_active_order_idx
  ON public.services (is_active, sort_order);

-- Seed from the existing static catalog (core editable fields). Detailed
-- intro/includes/outcomes/image are merged from the static content on the
-- public side when a column is left empty, so the current pages are unchanged.
INSERT INTO public.services (slug, title, short_desc, icon, category, sort_order, show_homepage)
VALUES
  ('startups',  'حلول الشركات الناشئة', 'بناء أساس منظم للانطلاق: الهوية، الحضور الرقمي، وترتيب الخطوات الأولى.', 'rocket',   'دعم الأعمال',        1, true),
  ('digital',   'الحلول الرقمية',       'مواقع ومتاجر ومنصات بتجربة استخدام واضحة وأداء سريع.',                   'monitor',  'الحلول الرقمية',      2, true),
  ('marketing', 'حلول التسويق والنمو',  'توجيه الجهود التسويقية نحو أولويات واضحة ونتائج قابلة للقياس.',           'trending', 'التسويق الرقمي',      3, true),
  ('ops',       'دعم التنظيم والتشغيل', 'ترتيب العمليات اليومية وتوثيق المسارات لتقليل التشتت.',                   'settings', 'الاستشارات الإدارية', 4, true),
  ('systems',   'البرامج والأنظمة',     'ترشيح الأدوات المناسبة والتدريب عليها قبل الاستثمار فيها.',               'layers',   'الحلول الرقمية',      5, true),
  ('teams',     'الكفاءات والفرق',      'تنسيق الاحتياج من الكفاءات وربطه بمتطلبات المرحلة.',                     'users',    'الاستشارات الإدارية', 6, true)
ON CONFLICT (slug) DO NOTHING;
