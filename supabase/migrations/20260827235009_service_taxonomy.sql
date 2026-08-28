-- Structured service taxonomy: Pillar -> Group -> Sub-service.
-- Additive, forward-only: does not touch or delete the legacy public.services
-- table, which stays in place for backward compatibility (existing admin
-- screens, historical requests referencing it, and the fallback path if this
-- migration has not run yet in a given environment).
--
-- Public reads only active rows, same pattern as public.services. All writes
-- are admin-only via has_role('admin'), matching the rest of the schema.

CREATE TABLE IF NOT EXISTS public.service_pillars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  image text,
  sort_order integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pillar_id uuid NOT NULL REFERENCES public.service_pillars(id) ON DELETE CASCADE,
  slug text NOT NULL,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (pillar_id, slug)
);

CREATE TABLE IF NOT EXISTS public.sub_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.service_groups(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE,
  title_ar text NOT NULL,
  title_en text NOT NULL,
  short_desc_ar text NOT NULL DEFAULT '',
  short_desc_en text NOT NULL DEFAULT '',
  is_selectable boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.service_pillars TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_pillars TO authenticated;
GRANT ALL ON public.service_pillars TO service_role;

GRANT SELECT ON public.service_groups TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_groups TO authenticated;
GRANT ALL ON public.service_groups TO service_role;

GRANT SELECT ON public.sub_services TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sub_services TO authenticated;
GRANT ALL ON public.sub_services TO service_role;

ALTER TABLE public.service_pillars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public reads active pillars"
  ON public.service_pillars FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "admins read all pillars"
  ON public.service_pillars FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins write pillars"
  ON public.service_pillars FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update pillars"
  ON public.service_pillars FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete pillars"
  ON public.service_pillars FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public reads active groups"
  ON public.service_groups FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "admins read all groups"
  ON public.service_groups FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins write groups"
  ON public.service_groups FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update groups"
  ON public.service_groups FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete groups"
  ON public.service_groups FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "public reads active sub_services"
  ON public.sub_services FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "admins read all sub_services"
  ON public.sub_services FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins write sub_services"
  ON public.sub_services FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update sub_services"
  ON public.sub_services FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins delete sub_services"
  ON public.sub_services FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS service_pillars_set_updated_at ON public.service_pillars;
CREATE TRIGGER service_pillars_set_updated_at
  BEFORE UPDATE ON public.service_pillars
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS service_groups_set_updated_at ON public.service_groups;
CREATE TRIGGER service_groups_set_updated_at
  BEFORE UPDATE ON public.service_groups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS sub_services_set_updated_at ON public.sub_services;
CREATE TRIGGER sub_services_set_updated_at
  BEFORE UPDATE ON public.sub_services
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS service_groups_pillar_idx ON public.service_groups (pillar_id, sort_order);
CREATE INDEX IF NOT EXISTS sub_services_group_idx ON public.sub_services (group_id, sort_order);

-- Seed the approved 3 pillars / 7 groups / 20 sub-services. Mirrors
-- src/data/service-taxonomy.ts exactly, which stays the static fallback and
-- source of truth for these fixed slugs/labels.
DO $$
DECLARE
  pillar_admin uuid;
  pillar_marketing uuid;
  pillar_digital uuid;
  group_id uuid;
BEGIN
  -- image: NULL عمدًا. src/assets/*.jpg صور مُجمَّعة عبر Vite (أسماء ملفات
  -- بهاش عند البناء)، لا مسارات عامة ثابتة — لا يوجد مجلد public/assets يخدم
  -- "/assets/solution-*.jpg" فعليًا. الواجهة (resolvedPillarImage في
  -- src/lib/service-taxonomy.functions.ts) تستخدم الصورة المجمَّعة الخاصة
  -- بهذا القطاع عبر الـ slug دومًا ما دام عمود القاعدة هذا ليس رابط http(s)
  -- عامًا فعليًا.
  INSERT INTO public.service_pillars (slug, title_ar, title_en, description_ar, description_en, image, sort_order)
  VALUES (
    'admin-operations-support', 'الدعم الإداري والتشغيلي', 'Administrative & Operational Support',
    'هيكلة العمليات الإدارية والمالية والتشغيلية، وإدارة الأعمال المكتبية اليومية — لمنشآت تحتاج أساسًا تنظيميًا واضحًا يقل معه الاعتماد على الأشخاص.',
    'Structuring administrative, financial, and operational processes, plus day-to-day office management — for businesses that need a clear organizational foundation that reduces dependency on specific people.',
    NULL, 1
  )
  ON CONFLICT (slug) DO NOTHING
  RETURNING id INTO pillar_admin;
  IF pillar_admin IS NULL THEN
    SELECT id INTO pillar_admin FROM public.service_pillars WHERE slug = 'admin-operations-support';
  END IF;

  INSERT INTO public.service_pillars (slug, title_ar, title_en, description_ar, description_en, image, sort_order)
  VALUES (
    'marketing-market-research', 'التسويق وأبحاث السوق', 'Marketing & Market Research',
    'من تنفيذ الحملات والمحتوى إلى دراسة السوق والمنافسين — لأصحاب الأعمال الذين يريدون قرارات تسويقية مبنية على بيانات حقيقية بدل التخمين.',
    'From campaign and content execution to market and competitor research — for businesses that want marketing decisions built on real data instead of guesswork.',
    NULL, 2
  )
  ON CONFLICT (slug) DO NOTHING
  RETURNING id INTO pillar_marketing;
  IF pillar_marketing IS NULL THEN
    SELECT id INTO pillar_marketing FROM public.service_pillars WHERE slug = 'marketing-market-research';
  END IF;

  INSERT INTO public.service_pillars (slug, title_ar, title_en, description_ar, description_en, image, sort_order)
  VALUES (
    'ai-digital-solutions', 'الذكاء الاصطناعي والحلول الرقمية', 'AI & Digital Solutions',
    'من الذكاء الاصطناعي والأتمتة إلى تطوير البرمجيات والبنية الرقمية — لمشاريع تحتاج حضورًا وأنظمة رقمية تعمل فعليًا لا مجرد واجهة.',
    'From AI and automation to software development and digital infrastructure — for projects that need digital systems that actually work, not just a front-end.',
    NULL, 3
  )
  ON CONFLICT (slug) DO NOTHING
  RETURNING id INTO pillar_digital;
  IF pillar_digital IS NULL THEN
    SELECT id INTO pillar_digital FROM public.service_pillars WHERE slug = 'ai-digital-solutions';
  END IF;

  -- Pillar 1 / Group A
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_admin, 'institutional-structuring', 'الهيكلة والتطوير المؤسسي', 'Institutional Structuring & Development', 1)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_admin AND slug = 'institutional-structuring';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'process-restructuring', 'إعادة تأهيل وهيكلة العمليات الإدارية والمالية والتشغيلية', 'Administrative, Financial & Operational Process Restructuring', 'إعادة بناء العمليات الأساسية لتعمل بكفاءة مع نمو المنشأة.', 'Rebuilding core processes to work efficiently as the business grows.', 1),
    (group_id, 'workflow-development', 'تطوير وتنظيم الإجراءات وسير العمل', 'Workflow & Procedure Development', 'توثيق وتنظيم مسارات العمل والمسؤوليات بوضوح.', 'Documenting and organizing workflows and responsibilities clearly.', 2),
    (group_id, 'executive-consulting', 'الاستشارات الإدارية العليا', 'Executive Management Consulting', 'استشارات إدارية على مستوى القرار الاستراتيجي.', 'Management consulting at the strategic decision-making level.', 3)
  ON CONFLICT (slug) DO NOTHING;

  -- Pillar 1 / Group B
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_admin, 'office-admin-support', 'الدعم الإداري والتشغيلي', 'Integrated Office & Administrative Support', 2)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_admin AND slug = 'office-admin-support';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'office-integrated-services', 'الخدمات الإدارية المتكاملة للمكاتب', 'Integrated Administrative Services for Offices', 'إدارة الأعمال المكتبية اليومية بشكل متكامل.', 'Comprehensive management of day-to-day office operations.', 1),
    (group_id, 'data-documents-invoices', 'تنظيم وإدخال البيانات والمستندات والفواتير', 'Data, Document & Invoice Organization and Entry', 'تنظيم وإدخال البيانات والمستندات والفواتير بدقة.', 'Accurate organization and entry of data, documents, and invoices.', 2),
    (group_id, 'business-follow-up', 'متابعة الأعمال والإجراءات الإدارية', 'Business & Administrative Procedure Follow-up', 'متابعة دورية لإنجاز الإجراءات الإدارية دون تعطيل.', 'Regular follow-up so administrative procedures never stall.', 3)
  ON CONFLICT (slug) DO NOTHING;

  -- Pillar 2 / Group A
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_marketing, 'marketing-execution', 'التسويق والتنفيذ', 'Marketing & Execution', 1)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_marketing AND slug = 'marketing-execution';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'marketing-services', 'تقديم الخدمات التسويقية', 'Marketing Services Delivery', 'تنفيذ الخدمات التسويقية الأساسية لمشروعك.', 'Delivering the core marketing services your project needs.', 1),
    (group_id, 'campaign-management', 'إدارة وتنفيذ الحملات التسويقية', 'Marketing Campaign Management & Execution', 'إدارة الحملات المدفوعة من التخطيط إلى القياس.', 'Managing paid campaigns from planning through measurement.', 2),
    (group_id, 'digital-content-marketing', 'التسويق الرقمي والمحتوى', 'Digital & Content Marketing', 'محتوى وتسويق رقمي يبني حضورًا مستمرًا للعلامة.', 'Digital and content marketing that builds a consistent brand presence.', 3)
  ON CONFLICT (slug) DO NOTHING;

  -- Pillar 2 / Group B
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_marketing, 'market-research-analysis', 'أبحاث السوق والتحليل', 'Market Research & Analysis', 2)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_marketing AND slug = 'market-research-analysis';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'market-competitor-study', 'دراسة الأسواق والمنافسين', 'Market & Competitor Studies', 'فهم موقع مشروعك مقارنة بالسوق والمنافسين.', 'Understanding your project''s position against the market and competitors.', 1),
    (group_id, 'market-research-surveys', 'أبحاث السوق واستطلاعات الرأي', 'Market Research & Opinion Surveys', 'جمع بيانات ميدانية موثوقة تدعم قراراتك.', 'Collecting reliable field data to support your decisions.', 2),
    (group_id, 'customer-opportunity-analysis', 'تحليل العملاء والفرص السوقية', 'Customer & Market Opportunity Analysis', 'تحليل سلوك العملاء لاكتشاف فرص نمو حقيقية.', 'Analyzing customer behavior to uncover real growth opportunities.', 3)
  ON CONFLICT (slug) DO NOTHING;

  -- Pillar 3 / Group A
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_digital, 'ai-automation', 'الذكاء الاصطناعي والأتمتة', 'AI & Automation', 1)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_digital AND slug = 'ai-automation';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'ai-solutions-technologies', 'حلول وتقنيات الذكاء الاصطناعي', 'AI Solutions & Technologies', 'توظيف تقنيات الذكاء الاصطناعي في مشروعك عمليًا.', 'Applying AI technologies to your project in practical ways.', 1),
    (group_id, 'business-process-automation', 'أتمتة الأعمال والإجراءات', 'Business Process Automation', 'أتمتة المهام المتكررة لتوفير وقت الفريق.', 'Automating repetitive tasks to free up your team''s time.', 2),
    (group_id, 'big-data-analytics', 'البيانات الضخمة وعلم وتحليل البيانات', 'Big Data, Data Science & Analytics', 'تحويل البيانات المتراكمة إلى قرارات واضحة.', 'Turning accumulated data into clear decisions.', 3)
  ON CONFLICT (slug) DO NOTHING;

  -- Pillar 3 / Group B
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_digital, 'software-digital-experiences', 'تطوير البرمجيات والتجارب الرقمية', 'Software Development & Digital Experiences', 2)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_digital AND slug = 'software-digital-experiences';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'app-development', 'تطوير التطبيقات', 'Application Development', 'بناء تطبيقات ويب وجوال تخدم أهداف عملك.', 'Building web and mobile applications that serve your business goals.', 1),
    (group_id, 'ui-ux-design', 'تصميم واجهة وتجربة المستخدم', 'UI/UX Design', 'تصميم واجهات واضحة تسهّل رحلة المستخدم.', 'Designing clear interfaces that ease the user''s journey.', 2),
    (group_id, 'software-tech-solutions', 'تطوير البرمجيات والحلول التقنية', 'Software Development & Technical Solutions', 'حلول برمجية مخصصة لاحتياج تقني محدد.', 'Custom software solutions built for a specific technical need.', 3)
  ON CONFLICT (slug) DO NOTHING;

  -- Pillar 3 / Group C
  INSERT INTO public.service_groups (pillar_id, slug, title_ar, title_en, sort_order)
  VALUES (pillar_digital, 'systems-digital-infrastructure', 'الأنظمة والبنية الرقمية', 'Systems & Digital Infrastructure', 3)
  ON CONFLICT (pillar_id, slug) DO NOTHING
  RETURNING id INTO group_id;
  IF group_id IS NULL THEN
    SELECT id INTO group_id FROM public.service_groups WHERE pillar_id = pillar_digital AND slug = 'systems-digital-infrastructure';
  END IF;
  INSERT INTO public.sub_services (group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, sort_order) VALUES
    (group_id, 'systems-integration', 'تكامل وربط الأنظمة', 'Systems Integration', 'ربط الأنظمة المختلفة لتعمل كمنظومة واحدة.', 'Connecting different systems to work as one integrated whole.', 1),
    (group_id, 'web-app-hosting', 'استضافة المواقع والتطبيقات', 'Website & Application Hosting', 'استضافة موثوقة تُبقي موقعك وتطبيقك متاحين دومًا.', 'Reliable hosting that keeps your site and app always available.', 2)
  ON CONFLICT (slug) DO NOTHING;
END $$;

-- ---------------------------------------------------------------------------
-- Structured selection on service_requests: preserve the exact
-- pillar/group/sub-service the visitor picked both as the stable slugs
-- (URL snapshots / legacy-compatible / human debugging) AND as nullable
-- relational UUIDs referencing the taxonomy tables above, which are the
-- AUTHORITATIVE relational values. ON DELETE SET NULL (never CASCADE):
-- deleting a pillar/group/sub-service from the catalog must never delete a
-- historical lead, only sever the now-stale relational pointer while the
-- slug snapshot and the free-text "service" column remain untouched.
-- ---------------------------------------------------------------------------
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS pillar_slug text,
  ADD COLUMN IF NOT EXISTS service_group_slug text,
  ADD COLUMN IF NOT EXISTS sub_service_slug text,
  ADD COLUMN IF NOT EXISTS pillar_id uuid REFERENCES public.service_pillars(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS service_group_id uuid REFERENCES public.service_groups(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sub_service_id uuid REFERENCES public.sub_services(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS service_requests_sub_service_idx
  ON public.service_requests (sub_service_slug) WHERE sub_service_slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS service_requests_sub_service_id_idx
  ON public.service_requests (sub_service_id) WHERE sub_service_id IS NOT NULL;

-- Resolves (pillar_slug, service_group_slug, sub_service_slug) — already
-- merged with whatever parent-change reset logic the caller needed — to
-- real relational IDs, enforcing the hierarchy server-side instead of
-- trusting whatever was passed in: a group slug is only honored if it
-- actually belongs to the resolved pillar, and a sub-service slug only if it
-- actually belongs to the resolved group. Any mismatch or unknown slug
-- resolves that level AND everything below it to NULL — both the id and the
-- echoed slug — so the persisted slug/id pair can never drift apart and the
-- hierarchy can never land on an inconsistent combination.
CREATE OR REPLACE FUNCTION public.resolve_taxonomy_selection(
  _pillar_slug text,
  _service_group_slug text,
  _sub_service_slug text,
  OUT _pillar_id uuid,
  OUT _service_group_id uuid,
  OUT _sub_service_id uuid,
  OUT _resolved_pillar_slug text,
  OUT _resolved_service_group_slug text,
  OUT _resolved_sub_service_slug text
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _pillar_slug IS NOT NULL THEN
    SELECT id INTO _pillar_id FROM public.service_pillars WHERE slug = _pillar_slug;
    IF _pillar_id IS NOT NULL THEN _resolved_pillar_slug := _pillar_slug; END IF;
  END IF;
  IF _pillar_id IS NOT NULL AND _service_group_slug IS NOT NULL THEN
    SELECT id INTO _service_group_id FROM public.service_groups
    WHERE slug = _service_group_slug AND pillar_id = _pillar_id;
    IF _service_group_id IS NOT NULL THEN _resolved_service_group_slug := _service_group_slug; END IF;
  END IF;
  IF _service_group_id IS NOT NULL AND _sub_service_slug IS NOT NULL THEN
    SELECT id INTO _sub_service_id FROM public.sub_services
    WHERE slug = _sub_service_slug AND group_id = _service_group_id;
    IF _sub_service_id IS NOT NULL THEN _resolved_sub_service_slug := _sub_service_slug; END IF;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.resolve_taxonomy_selection(text, text, text) FROM PUBLIC;

-- Sentinel used only to tell "caller omitted this parameter" (keep whatever
-- is already stored) apart from "caller passed NULL/empty on purpose" (clear
-- this level and everything below it). A bare NULL default cannot carry that
-- distinction, since Supabase RPC calls simply drop an omitted named
-- parameter from the request and it arrives as the SQL default — which must
-- therefore be this sentinel, never NULL, for the 3 taxonomy parameters
-- below. It can never collide with a real slug (our slugs are lowercase
-- kebab-case taxonomy identifiers only).

-- The pre-existing save_lead_draft/submit_lead_draft signatures (10 and 11
-- text/uuid arguments respectively) must be dropped before re-creating them
-- with 3 additional trailing parameters: CREATE OR REPLACE only replaces a
-- function with the IDENTICAL argument-type signature. A different arity is
-- a NEW overload, not a replacement — and since PostgREST/Supabase RPC calls
-- pass arguments by name, a call naming only the original 10 (or 11) params
-- would then match BOTH the untouched old function (exact match) and the
-- new one (remaining params filled by DEFAULT NULL), which Postgres rejects
-- as an ambiguous "function ... is not unique" call. Dropping the exact old
-- signature first avoids that ambiguity entirely: there is only ever one
-- save_lead_draft/submit_lead_draft after this migration runs, and old
-- callers that omit the 3 new params keep working via those params' own
-- defaults.
DROP FUNCTION IF EXISTS public.save_lead_draft(uuid, text, text, text, text, text, text, text, text, text);
DROP FUNCTION IF EXISTS public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.save_lead_draft(
  _token uuid,
  _name text,
  _phone text,
  _email text,
  _company text,
  _service text,
  _situation text,
  _message text,
  _source text,
  _step text,
  -- '__AMA_TAXONOMY_UNSET__' (never a real slug): distinguishes "this
  -- named parameter was omitted by the caller" from "the caller explicitly
  -- passed NULL/empty to clear this level". See the sentinel note above.
  _pillar_slug text DEFAULT '__AMA_TAXONOMY_UNSET__',
  _service_group_slug text DEFAULT '__AMA_TAXONOMY_UNSET__',
  _sub_service_slug text DEFAULT '__AMA_TAXONOMY_UNSET__'
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _existing_id uuid;
  _existing_status text;
  _existing_pillar_slug text;
  _existing_group_slug text;
  _existing_sub_slug text;
  _pillar_given boolean := _pillar_slug IS DISTINCT FROM '__AMA_TAXONOMY_UNSET__';
  _group_given boolean := _service_group_slug IS DISTINCT FROM '__AMA_TAXONOMY_UNSET__';
  _sub_given boolean := _sub_service_slug IS DISTINCT FROM '__AMA_TAXONOMY_UNSET__';
  _in_pillar text := CASE WHEN _pillar_given THEN nullif(trim(_pillar_slug), '') END;
  _in_group text := CASE WHEN _group_given THEN nullif(trim(_service_group_slug), '') END;
  _in_sub text := CASE WHEN _sub_given THEN nullif(trim(_sub_service_slug), '') END;
  _merged_pillar text;
  _merged_group text;
  _merged_sub text;
  _resolved record;
BEGIN
  IF coalesce(trim(_name), '') = ''
     AND coalesce(trim(_phone), '') = ''
     AND coalesce(trim(_email), '') = '' THEN
    RETURN NULL;
  END IF;
  IF _token IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id, status, pillar_slug, service_group_slug, sub_service_slug
  INTO _existing_id, _existing_status, _existing_pillar_slug, _existing_group_slug, _existing_sub_slug
  FROM public.service_requests
  WHERE draft_token = _token;

  -- Merge: an omitted level keeps whatever this draft already had; a level
  -- whose PARENT changed (or was cleared) and that was not itself explicitly
  -- re-supplied resets to NULL instead of carrying a now-stale child forward.
  _merged_pillar := CASE WHEN _pillar_given THEN _in_pillar ELSE _existing_pillar_slug END;
  _merged_group := CASE
    WHEN _group_given THEN _in_group
    WHEN _pillar_given THEN NULL
    ELSE _existing_group_slug
  END;
  _merged_sub := CASE
    WHEN _sub_given THEN _in_sub
    WHEN _group_given OR _pillar_given THEN NULL
    ELSE _existing_sub_slug
  END;

  SELECT * INTO _resolved FROM public.resolve_taxonomy_selection(_merged_pillar, _merged_group, _merged_sub);

  IF _existing_id IS NULL THEN
    INSERT INTO public.service_requests
      (name, phone, email, company, service, situation, message, source,
       current_step, status, draft_token, last_activity_at,
       pillar_slug, service_group_slug, sub_service_slug,
       pillar_id, service_group_id, sub_service_id)
    VALUES
      (coalesce(nullif(trim(_name), ''), 'زائر'), coalesce(_phone, ''), nullif(trim(_email), ''),
       nullif(trim(_company), ''), coalesce(nullif(trim(_service), ''), 'غير محدد'),
       nullif(trim(_situation), ''), nullif(trim(_message), ''),
       coalesce(nullif(trim(_source), ''), 'unknown'),
       _step, 'incomplete', _token, now(),
       _resolved._resolved_pillar_slug, _resolved._resolved_service_group_slug, _resolved._resolved_sub_service_slug,
       _resolved._pillar_id, _resolved._service_group_id, _resolved._sub_service_id)
    RETURNING id INTO _existing_id;
    RETURN _existing_id;
  END IF;

  IF _existing_status IS DISTINCT FROM 'incomplete' THEN
    RETURN _existing_id;
  END IF;

  UPDATE public.service_requests SET
    name = coalesce(nullif(trim(_name), ''), name),
    phone = coalesce(nullif(trim(_phone), ''), phone),
    email = coalesce(nullif(trim(_email), ''), email),
    company = coalesce(nullif(trim(_company), ''), company),
    service = coalesce(nullif(trim(_service), ''), service),
    situation = coalesce(nullif(trim(_situation), ''), situation),
    message = coalesce(nullif(trim(_message), ''), message),
    current_step = coalesce(_step, current_step),
    pillar_slug = _resolved._resolved_pillar_slug,
    service_group_slug = _resolved._resolved_service_group_slug,
    sub_service_slug = _resolved._resolved_sub_service_slug,
    pillar_id = _resolved._pillar_id,
    service_group_id = _resolved._service_group_id,
    sub_service_id = _resolved._sub_service_id,
    last_activity_at = now()
  WHERE id = _existing_id;

  RETURN _existing_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.submit_lead_draft(
  _token uuid,
  _name text,
  _phone text,
  _email text,
  _company text,
  _service text,
  _situation text,
  _stage text,
  _budget text,
  _message text,
  _source text,
  _pillar_slug text DEFAULT '__AMA_TAXONOMY_UNSET__',
  _service_group_slug text DEFAULT '__AMA_TAXONOMY_UNSET__',
  _sub_service_slug text DEFAULT '__AMA_TAXONOMY_UNSET__'
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _id uuid;
  _existing_pillar_slug text;
  _existing_group_slug text;
  _existing_sub_slug text;
  _pillar_given boolean := _pillar_slug IS DISTINCT FROM '__AMA_TAXONOMY_UNSET__';
  _group_given boolean := _service_group_slug IS DISTINCT FROM '__AMA_TAXONOMY_UNSET__';
  _sub_given boolean := _sub_service_slug IS DISTINCT FROM '__AMA_TAXONOMY_UNSET__';
  _in_pillar text := CASE WHEN _pillar_given THEN nullif(trim(_pillar_slug), '') END;
  _in_group text := CASE WHEN _group_given THEN nullif(trim(_service_group_slug), '') END;
  _in_sub text := CASE WHEN _sub_given THEN nullif(trim(_sub_service_slug), '') END;
  _merged_pillar text;
  _merged_group text;
  _merged_sub text;
  _resolved record;
BEGIN
  IF _token IS NOT NULL THEN
    SELECT id, pillar_slug, service_group_slug, sub_service_slug
    INTO _id, _existing_pillar_slug, _existing_group_slug, _existing_sub_slug
    FROM public.service_requests
    WHERE draft_token = _token AND status = 'incomplete';
  END IF;

  -- Same merge as save_lead_draft: an omitted level keeps whatever this
  -- draft already had; a level whose PARENT changed (or was cleared) and
  -- that was not itself explicitly re-supplied resets to NULL instead of
  -- carrying a now-stale child forward.
  _merged_pillar := CASE WHEN _pillar_given THEN _in_pillar ELSE _existing_pillar_slug END;
  _merged_group := CASE
    WHEN _group_given THEN _in_group
    WHEN _pillar_given THEN NULL
    ELSE _existing_group_slug
  END;
  _merged_sub := CASE
    WHEN _sub_given THEN _in_sub
    WHEN _group_given OR _pillar_given THEN NULL
    ELSE _existing_sub_slug
  END;

  SELECT * INTO _resolved FROM public.resolve_taxonomy_selection(_merged_pillar, _merged_group, _merged_sub);

  IF _id IS NULL THEN
    INSERT INTO public.service_requests
      (name, phone, email, company, service, situation, stage, budget, message,
       source, status, current_step, draft_token, last_activity_at,
       pillar_slug, service_group_slug, sub_service_slug,
       pillar_id, service_group_id, sub_service_id)
    VALUES
      (_name, _phone, nullif(trim(_email), ''), nullif(trim(_company), ''), _service,
       nullif(trim(_situation), ''), nullif(trim(_stage), ''), nullif(trim(_budget), ''),
       nullif(trim(_message), ''), coalesce(nullif(trim(_source), ''), 'direct-request'),
       'new', 'submitted', _token, now(),
       _resolved._resolved_pillar_slug, _resolved._resolved_service_group_slug, _resolved._resolved_sub_service_slug,
       _resolved._pillar_id, _resolved._service_group_id, _resolved._sub_service_id)
    RETURNING id INTO _id;
    RETURN _id;
  END IF;

  UPDATE public.service_requests SET
    name = _name,
    phone = _phone,
    email = nullif(trim(_email), ''),
    company = nullif(trim(_company), ''),
    service = _service,
    situation = coalesce(nullif(trim(_situation), ''), situation),
    stage = nullif(trim(_stage), ''),
    budget = nullif(trim(_budget), ''),
    message = nullif(trim(_message), ''),
    status = 'new',
    current_step = 'submitted',
    pillar_slug = _resolved._resolved_pillar_slug,
    service_group_slug = _resolved._resolved_service_group_slug,
    sub_service_slug = _resolved._resolved_sub_service_slug,
    pillar_id = _resolved._pillar_id,
    service_group_id = _resolved._service_group_id,
    sub_service_id = _resolved._sub_service_id,
    last_activity_at = now()
  WHERE id = _id;

  RETURN _id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text) TO anon, authenticated;
