-- Aligns the public services catalog with the company's three actual service
-- contracts. Each contract is ONE main service; its contracted sub-activities
-- become that service's `includes` list, which the /solutions and
-- /solutions/$slug pages already render (with Service/Breadcrumb/OfferCatalog
-- structured data). Insert/UPDATE only — no schema changes.
--
-- Per the client: the site's services are exactly these three sections, so the
-- earlier generic placeholder services are deactivated (not deleted — history
-- and any references are preserved; they simply stop appearing publicly).
-- Icons use names from the WhyUsIcons vector library.

-- 1) Retire the old generic services (kept in the table, hidden from the site).
UPDATE public.services
   SET is_active = false, show_homepage = false
 WHERE slug IN ('startups', 'digital', 'marketing', 'ops', 'systems', 'teams');

-- 2) The three contracted main services.
INSERT INTO public.services
  (slug, title, short_desc, intro, icon, category, includes, outcomes, sort_order, show_homepage, is_active)
VALUES
  (
    'admin-operations-support',
    'الدعم الإداري والتشغيلي',
    'دعم إداري وتشغيلي متكامل وإعادة هيكلة العمليات لرفع كفاءة منشأتك.',
    'نساعد المنشآت على تنظيم عملياتها الإدارية والمالية والتشغيلية وإعادة هيكلتها عند الحاجة، مع دعم إداري متكامل يغطي الإجراءات وسير العمل والبيانات والمستندات ومتابعة الأعمال — لتعمل المنشأة بكفاءة أعلى واعتماد أقل على الأشخاص.',
    'gear',
    'خدماتنا الرئيسية',
    ARRAY[
      'إعادة تأهيل وهيكلة العمليات الإدارية والمالية والتشغيلية',
      'تطوير وتنظيم الإجراءات وسير العمل',
      'الخدمات الإدارية المتكاملة للمكاتب',
      'تنظيم وإدخال البيانات والمستندات والفواتير',
      'متابعة الأعمال والإجراءات الإدارية',
      'الاستشارات الإدارية العليا'
    ]::text[],
    ARRAY['كفاءة تشغيل أعلى','إجراءات موثّقة وأدوار واضحة','تفرّغ للأنشطة الأساسية']::text[],
    1, true, true
  ),
  (
    'marketing-market-research',
    'التسويق وأبحاث السوق',
    'تسويق وأبحاث سوق من التخطيط إلى التنفيذ بقرارات مدعومة بالبيانات.',
    'نقدّم خدمات التسويق وأبحاث السوق من التخطيط إلى التنفيذ: حملات وتسويق رقمي ومحتوى، مبنية على دراسة السوق والمنافسين وتحليل العملاء والفرص السوقية — لتصل رسالتك للجمهور المناسب بقرارات مدعومة بالبيانات لا بالافتراضات.',
    'strategy',
    'خدماتنا الرئيسية',
    ARRAY[
      'تقديم الخدمات التسويقية',
      'إدارة وتنفيذ الحملات التسويقية',
      'التسويق الرقمي والمحتوى',
      'دراسة الأسواق والمنافسين',
      'أبحاث السوق واستطلاعات الرأي',
      'تحليل العملاء والفرص السوقية'
    ]::text[],
    ARRAY['قرارات تسويقية مبنية على بيانات','وصول أدق للجمهور المستهدف','فهم أوضح للسوق والمنافسين']::text[],
    2, true, true
  ),
  (
    'ai-digital-solutions',
    'الذكاء الاصطناعي والحلول الرقمية',
    'حلول رقمية وذكاء اصطناعي وتكامل أنظمة وتطوير تطبيقات ضمن منظومة واحدة.',
    'نبني حلولًا رقمية متكاملة مدعومة بالذكاء الاصطناعي: أتمتة الأعمال، وتكامل الأنظمة، وتطوير التطبيقات والبرمجيات، وتصميم تجربة المستخدم، مع الاستضافة وتحليل البيانات الضخمة — منظومة تقنية واحدة تنمو مع أعمالك.',
    'star',
    'خدماتنا الرئيسية',
    ARRAY[
      'حلول وتقنيات الذكاء الاصطناعي',
      'أتمتة الأعمال والإجراءات',
      'تكامل وربط الأنظمة',
      'تطوير التطبيقات',
      'تصميم واجهة وتجربة المستخدم',
      'البيانات الضخمة وعلم وتحليل البيانات',
      'استضافة المواقع والتطبيقات',
      'تطوير البرمجيات والحلول التقنية'
    ]::text[],
    ARRAY['أتمتة تقلّل الجهد اليدوي','أنظمة مترابطة وبيانات موحّدة','حضور رقمي قابل للتوسع']::text[],
    3, true, true
  )
ON CONFLICT (slug) DO NOTHING;
