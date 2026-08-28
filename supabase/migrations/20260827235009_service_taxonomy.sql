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
  INSERT INTO public.service_pillars (slug, title_ar, title_en, description_ar, description_en, image, sort_order)
  VALUES (
    'admin-operations-support', 'الدعم الإداري والتشغيلي', 'Administrative & Operational Support',
    'هيكلة العمليات الإدارية والمالية والتشغيلية، وإدارة الأعمال المكتبية اليومية — لمنشآت تحتاج أساسًا تنظيميًا واضحًا يقل معه الاعتماد على الأشخاص.',
    'Structuring administrative, financial, and operational processes, plus day-to-day office management — for businesses that need a clear organizational foundation that reduces dependency on specific people.',
    '/assets/solution-ops.jpg', 1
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
    '/assets/solution-marketing.jpg', 2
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
    '/assets/solution-digital.jpg', 3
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
-- pillar/group/sub-service the visitor picked, as stable slugs referencing
-- the taxonomy above, alongside the existing free-text "service" snapshot
-- column (kept as-is for full backward compatibility with historical rows
-- and any code still reading it).
-- ---------------------------------------------------------------------------
ALTER TABLE public.service_requests
  ADD COLUMN IF NOT EXISTS pillar_slug text,
  ADD COLUMN IF NOT EXISTS service_group_slug text,
  ADD COLUMN IF NOT EXISTS sub_service_slug text;

CREATE INDEX IF NOT EXISTS service_requests_sub_service_idx
  ON public.service_requests (sub_service_slug) WHERE sub_service_slug IS NOT NULL;

-- New optional parameters appended with defaults: existing callers that omit
-- them keep working unchanged (Supabase RPC calls pass named JSON params, so
-- argument order never matters here).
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
  _pillar_slug text DEFAULT NULL,
  _service_group_slug text DEFAULT NULL,
  _sub_service_slug text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _existing_id uuid;
  _existing_status text;
BEGIN
  IF coalesce(trim(_name), '') = ''
     AND coalesce(trim(_phone), '') = ''
     AND coalesce(trim(_email), '') = '' THEN
    RETURN NULL;
  END IF;
  IF _token IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT id, status INTO _existing_id, _existing_status
  FROM public.service_requests
  WHERE draft_token = _token;

  IF _existing_id IS NULL THEN
    INSERT INTO public.service_requests
      (name, phone, email, company, service, situation, message, source,
       current_step, status, draft_token, last_activity_at,
       pillar_slug, service_group_slug, sub_service_slug)
    VALUES
      (coalesce(nullif(trim(_name), ''), 'زائر'), coalesce(_phone, ''), nullif(trim(_email), ''),
       nullif(trim(_company), ''), coalesce(nullif(trim(_service), ''), 'غير محدد'),
       nullif(trim(_situation), ''), nullif(trim(_message), ''),
       coalesce(nullif(trim(_source), ''), 'unknown'),
       _step, 'incomplete', _token, now(),
       nullif(trim(_pillar_slug), ''), nullif(trim(_service_group_slug), ''), nullif(trim(_sub_service_slug), ''))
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
    pillar_slug = coalesce(nullif(trim(_pillar_slug), ''), pillar_slug),
    service_group_slug = coalesce(nullif(trim(_service_group_slug), ''), service_group_slug),
    sub_service_slug = coalesce(nullif(trim(_sub_service_slug), ''), sub_service_slug),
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
  _pillar_slug text DEFAULT NULL,
  _service_group_slug text DEFAULT NULL,
  _sub_service_slug text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _id uuid;
BEGIN
  IF _token IS NOT NULL THEN
    SELECT id INTO _id FROM public.service_requests
    WHERE draft_token = _token AND status = 'incomplete';
  END IF;

  IF _id IS NULL THEN
    INSERT INTO public.service_requests
      (name, phone, email, company, service, situation, stage, budget, message,
       source, status, current_step, draft_token, last_activity_at,
       pillar_slug, service_group_slug, sub_service_slug)
    VALUES
      (_name, _phone, nullif(trim(_email), ''), nullif(trim(_company), ''), _service,
       nullif(trim(_situation), ''), nullif(trim(_stage), ''), nullif(trim(_budget), ''),
       nullif(trim(_message), ''), coalesce(nullif(trim(_source), ''), 'direct-request'),
       'new', 'submitted', _token, now(),
       nullif(trim(_pillar_slug), ''), nullif(trim(_service_group_slug), ''), nullif(trim(_sub_service_slug), ''))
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
    pillar_slug = coalesce(nullif(trim(_pillar_slug), ''), pillar_slug),
    service_group_slug = coalesce(nullif(trim(_service_group_slug), ''), service_group_slug),
    sub_service_slug = coalesce(nullif(trim(_sub_service_slug), ''), sub_service_slug),
    last_activity_at = now()
  WHERE id = _id;

  RETURN _id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_lead_draft(uuid, text, text, text, text, text, text, text, text, text, text, text, text, text) TO anon, authenticated;
