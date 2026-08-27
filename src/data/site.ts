import solutionDigital from "@/assets/solution-digital.jpg";
import solutionMarketing from "@/assets/solution-marketing.jpg";
import solutionStartups from "@/assets/solution-startups.jpg";
import solutionOps from "@/assets/solution-ops.jpg";
import solutionSystems from "@/assets/solution-systems.jpg";
import solutionTeams from "@/assets/solution-teams.jpg";
import systemAccounting from "@/assets/systems/accounting.jpg";
import systemHr from "@/assets/systems/hr.jpg";
import systemCrm from "@/assets/systems/crm.jpg";
import systemMarketing from "@/assets/systems/marketing-tools.jpg";
import systemProjects from "@/assets/systems/projects.jpg";
import systemEcommerce from "@/assets/systems/ecommerce.jpg";

/** النطاق الإنتاجي للموقع — يُستخدم لبناء روابط canonical/og:url المطلقة وخريطة الموقع. */
export const SITE_URL = "https://amaalammaj.com";

export const nav = [
  { label: "الرئيسية", to: "/" as const },
  { label: "أعمالنا", to: "/portfolio" as const },
];

export const navAnchors = [
  { label: "الحلول", labelEn: "Solutions", to: "/solutions" as const },
  { label: "أعمالنا", labelEn: "Our Work", to: "/portfolio" as const },
  {
    label: "لماذا AMA BUSINESS SOLUTIONS",
    labelEn: "Why AMA BUSINESS SOLUTIONS",
    to: "/why-us" as const,
  },
  { label: "البرامج والأنظمة", labelEn: "Systems & Software", to: "/systems" as const },
  { label: "طلب خدمة", labelEn: "Request Service", to: "/request" as const },
];

export const trustStrip = [
  {
    title: "حلول متكاملة",
    titleEn: "Integrated solutions",
    desc: "منظومة واحدة بدل تعدد الجهات",
    descEn: "One system instead of scattered providers",
  },
  {
    title: "تجربة مخصصة",
    titleEn: "Tailored experience",
    desc: "حسب مرحلة مشروعك واحتياجه",
    descEn: "Matched to your project's stage and needs",
  },
  {
    title: "فريق وخبرات متنوعة",
    titleEn: "A multi-disciplinary team",
    desc: "تقنية وتصميم وتسويق وتشغيل",
    descEn: "Technology, design, marketing, and operations",
  },
  {
    title: "دعم مستمر للنمو",
    titleEn: "Ongoing growth support",
    desc: "متابعة واضحة بعد التنفيذ",
    descEn: "Clear follow-up after delivery",
  },
];

export const challenges = [
  "تعدد مزودي الخدمات",
  "صعوبة اختيار الحلول",
  "عدم وضوح الأولويات",
  "ضعف التنظيم",
  "تشتت الجهود التسويقية",
  "صعوبة بناء فريق مناسب",
];

export const challengesEn = [
  "Too many separate service providers",
  "Difficulty choosing the right solutions",
  "Unclear priorities",
  "Weak organization",
  "Scattered marketing efforts",
  "Difficulty building the right team",
];

export type Solution = {
  id: string;
  title: string;
  desc: string;
  icon: string;
  image: string;
  intro: string;
  includes: string[];
  outcomes: string[];
  /** نص دعوة العمل الافتراضي الخاص بهذا الحل تحديدًا (تكمله لوحة التحكم عبر cta_label عند وجوده). */
  defaultCtaLabel: string;
};

export const solutions: Solution[] = [
  {
    id: "startups",
    title: "حلول الشركات الناشئة",
    desc: "بناء أساس منظم للانطلاق: الهوية، الحضور الرقمي، وترتيب الخطوات الأولى.",
    icon: "rocket",
    image: solutionStartups,
    intro:
      "لمؤسسي المشاريع الناشئة الذين لديهم فكرة واضحة لكنهم لا يعرفون من أين يبدأون: نساعدهم على تحويل الفكرة إلى مشروع قابل للتنفيذ عبر ترتيب الأولويات وبناء الهوية وأول حضور رقمي، بخطوات واضحة ومناسبة لميزانية البداية.",
    includes: [
      "جلسة تحليل الفكرة وتحديد الأولويات",
      "الهوية التجارية الأساسية",
      "صفحة تعريفية أو موقع أولي",
      "خطة الانطلاق للأشهر الأولى",
    ],
    outcomes: ["وضوح في الخطوة التالية", "حضور رقمي احترافي مبكر", "إنفاق مدروس بلا تشتت"],
    defaultCtaLabel: "ابدأ رحلة مشروعك",
  },
  {
    id: "digital",
    title: "الحلول الرقمية",
    desc: "موقع أو متجر إلكتروني يُترجم الزيارات فعليًا إلى نتائج، بتجربة استخدام واضحة وأداء سريع.",
    icon: "monitor",
    image: solutionDigital,
    intro:
      "لأصحاب الأعمال الذين يحتاجون موقعًا أو متجرًا إلكترونيًا يعكس مستوى أعمالهم فعليًا، أو يعانون من موقع بطيء لا يُترجم الزيارات إلى نتائج: نصمم ونطوّر المواقع والمتاجر والمنصات بتجربة استخدام واضحة وسرعة عالية وتوافق كامل مع الجوال ومحركات البحث.",
    includes: [
      "موقع تعريفي أو متجر إلكتروني",
      "تصميم واجهات وتجربة استخدام",
      "تحسين الأداء وسرعة التحميل",
      "تهيئة السيو الأساسية والربط بالتحليلات",
    ],
    outcomes: ["تجربة زائر أوضح", "معدل تحويل أعلى", "قابلية توسّع لاحقة"],
    defaultCtaLabel: "اطلب موقعك أو متجرك",
  },
  {
    id: "marketing",
    title: "حلول التسويق والنمو",
    desc: "توجيه الجهود التسويقية نحو أولويات واضحة ونتائج قابلة للقياس.",
    icon: "trending",
    image: solutionMarketing,
    intro:
      "لمن ينفق على التسويق دون نتائج واضحة، أو يحتاج بداية مدروسة بدل التجربة العشوائية: نبني خطة تسويق مبنية على أهداف واضحة وقنوات مناسبة لجمهورك، مع قياس دوري يوضح ما الذي ينجح فعلًا.",
    includes: [
      "تحديد الجمهور والرسائل",
      "خطة قنوات ومحتوى",
      "إدارة الحملات المدفوعة",
      "تقارير أداء دورية",
    ],
    outcomes: ["عملاء محتملون أكثر جودة", "تكلفة اكتساب أقل", "قرارات مبنية على أرقام"],
    defaultCtaLabel: "اطلب خطة تسويقية",
  },
  {
    id: "ops",
    title: "دعم التنظيم والتشغيل",
    desc: "ترتيب العمليات اليومية وتوثيق المسارات لتقليل التشتت.",
    icon: "settings",
    image: solutionOps,
    intro:
      "لأصحاب الأعمال الذين تتوسع منشآتهم لكن عملياتها لا تزال تُدار يدويًا أو تعتمد على أشخاص محددين: نرتّب العمليات اليومية ونوثّق المسارات والمسؤوليات، لتقل الاعتماد على الأشخاص وتزيد كفاءة الفريق.",
    includes: [
      "تحليل العمليات الحالية",
      "توثيق الإجراءات والمسارات",
      "تنظيم المهام والمسؤوليات",
      "مؤشرات متابعة تشغيلية",
    ],
    outcomes: ["وقت أقل في المتابعة", "أخطاء تشغيلية أقل", "جاهزية أفضل للتوسع"],
    defaultCtaLabel: "اطلب تنظيم عملياتك",
  },
  {
    id: "systems",
    title: "البرامج والأنظمة",
    desc: "ترشيح الأدوات المناسبة والتدريب عليها قبل الاستثمار فيها.",
    icon: "layers",
    image: solutionSystems,
    intro:
      "لمن يواجه صعوبة في اختيار البرنامج المناسب وسط كثرة الخيارات، أو اشترى نظامًا لم يُستخدم فعليًا: نساعدك على اختيار الأنظمة المناسبة لحجم مشروعك وميزانيته، ثم نهيّئها وندرّب فريقك عليها قبل أن تستثمر فيها.",
    includes: [
      "تحديد الاحتياج من الأنظمة",
      "ترشيح ومقارنة الخيارات",
      "التهيئة ونقل البيانات",
      "تدريب الفريق والدعم",
    ],
    outcomes: ["اشتراكات أقل وأجدى", "بيانات منظمة", "اعتماد فعلي من الفريق"],
    defaultCtaLabel: "اطلب استشارة الأنظمة",
  },
  {
    id: "teams",
    title: "الكفاءات والفرق",
    desc: "تنسيق الاحتياج من الكفاءات وربطه بمتطلبات المرحلة.",
    icon: "users",
    image: solutionTeams,
    intro:
      "لأصحاب الأعمال الذين يحتاجون كفاءة محددة لمرحلة معينة دون التزام توظيف دائم غير ضروري: نحدد الكفاءات التي يحتاجها مشروعك في مرحلته الحالية، ونساعدك على استقطابها أو الاستعانة بها بالنمط المناسب.",
    includes: [
      "تحديد الأدوار المطلوبة",
      "وصف وظيفي ومعايير اختيار",
      "ترشيح كفاءات وشركاء تنفيذ",
      "ترتيب نمط التعاون",
    ],
    outcomes: ["فريق مناسب للمرحلة", "توظيف أقل مخاطرة", "إنتاجية أسرع"],
    defaultCtaLabel: "اطلب الكفاءة المناسبة",
  },
];

export const growthStages = [
  {
    no: "01",
    title: "ابدأ",
    short: "حوّل فكرتك إلى بداية منظمة",
    details: ["ترتيب الفكرة والأولويات", "الهوية الأساسية", "الحضور الرقمي الأول"],
  },
  {
    no: "02",
    title: "نظّم",
    short: "نظّم أعمالك وابنِ تشغيلًا أكثر كفاءة",
    details: ["توثيق العمليات", "ترشيح الأنظمة المناسبة", "تنظيم المهام والفريق"],
  },
  {
    no: "03",
    title: "انطلق",
    short: "اصنع حضورًا رقميًا يعبّر عن مشروعك",
    details: ["موقع أو متجر إلكتروني", "محتوى وهوية بصرية", "إطلاق تسويقي مدروس"],
  },
  {
    no: "04",
    title: "نمُ",
    short: "اتخذ قرارات أفضل ووسّع أعمالك بثقة",
    details: ["قياس الأداء", "تحسين مستمر", "خطط توسع واضحة"],
  },
];

export const whyUs = [
  {
    title: "فهم شامل لرحلة المشروع",
    titleEn: "A full understanding of your project's journey",
    metric: "من الفكرة إلى التوسع",
    metricEn: "From idea to scale",
    description:
      "نتعامل مع مشروعك كرحلة متصلة لا كطلبات منفصلة: نبدأ بفهم مرحلتك الحالية — فكرة، انطلاق، أو توسّع — ثم نبني خطة استشارات إدارية وتنظيم أعمال تراكمية تخدم المرحلة التالية بدل حلول مؤقتة.",
    descriptionEn:
      "We treat your project as one continuous journey, not a set of separate requests: we start by understanding your current stage — idea, launch, or scale-up — then build a cumulative business-consulting and organization plan that serves the next stage, instead of one-off fixes.",
    benefits: [
      "تشخيص أولي لمرحلة مشروعك واحتياجاته الفعلية قبل اقتراح أي حل",
      "خطة عمل تراكمية تبني كل مرحلة على ما قبلها بدل البدء من الصفر كل مرة",
      "متابعة مستمرة مع تطوّر المشروع من فكرة إلى منشأة قائمة",
    ],
    benefitsEn: [
      "An initial diagnosis of your project's stage and real needs before any solution is proposed",
      "A cumulative plan where every stage builds on the last, instead of starting from zero each time",
      "Ongoing follow-up as your project grows from an idea into an established business",
    ],
    keywords: ["استشارات إدارية للشركات الناشئة", "تنظيم أعمال", "مراحل نمو المشروع"],
    keywordsEn: [
      "management consulting for startups",
      "business organization",
      "project growth stages",
    ],
  },
  {
    title: "حلول مرنة حسب المرحلة",
    titleEn: "Flexible solutions by stage",
    metric: "بلا باقات جامدة",
    metricEn: "No rigid packages",
    description:
      "لا نفرض باقات موحدة على كل عميل: نصمم مزيج الخدمات المناسب لحجم منشأتك ومرحلتها من بين الحلول الرقمية والهوية البصرية والتسويق ودعم التشغيل، فيدفع كل عميل لما يحتاجه فعليًا لا أكثر.",
    descriptionEn:
      "We don't force a one-size-fits-all package on every client: we design the mix of services that fits your business's size and stage — from digital solutions to brand identity, marketing, and operational support — so you pay only for what you actually need.",
    benefits: [
      "تسعير وخدمات مبنية على احتياجك الفعلي لا على باقة جاهزة",
      "إمكانية التوسع في الخدمات لاحقًا دون إعادة بناء ما سبق",
      "مرونة في تعديل الخطة إذا تغيّرت أولويات المشروع",
    ],
    benefitsEn: [
      "Pricing and services built around your real need, not a pre-set package",
      "Room to add services later without rebuilding what came before",
      "Flexibility to adjust the plan if your project's priorities change",
    ],
    keywords: ["حلول رقمية للمنشآت الصغيرة", "خدمات مرنة بلا باقات", "تخصيص الخدمات حسب المرحلة"],
    keywordsEn: [
      "digital solutions for small businesses",
      "flexible services without packages",
      "services tailored by stage",
    ],
  },
  {
    title: "فريق متعدد التخصصات",
    titleEn: "A multi-disciplinary team",
    metric: "تقنية · تصميم · تسويق",
    metricEn: "Technology · Design · Marketing",
    description:
      "فريق واحد يجمع الاستراتيجية والتقنية والتصميم والتسويق ودعم التشغيل، فتصل القرارات متسقة بين الهوية البصرية والموقع والحملات التسويقية بدل تضارب مخرجات جهات متعددة لا تتحدث مع بعضها.",
    descriptionEn:
      "One team brings together strategy, technology, design, marketing, and operational support, so decisions stay consistent across your brand identity, website, and campaigns — instead of conflicting output from multiple providers that don't talk to each other.",
    benefits: [
      "تنسيق داخلي كامل بين التصميم والتقنية والتسويق دون طرف ثالث",
      "قرار واحد متسق بدل توفيق مخرجات متضاربة من عدة مزوّدين",
      "سرعة تنفيذ أعلى لأن كل التخصصات تعمل على نفس الملف",
    ],
    benefitsEn: [
      "Full internal coordination between design, technology, and marketing — no third party needed",
      "One consistent decision instead of reconciling conflicting output from several vendors",
      "Faster delivery because every discipline works from the same file",
    ],
    keywords: ["فريق تسويق وتصميم وتقنية", "خدمات متكاملة للأعمال", "استشارات تسويق رقمي"],
    keywordsEn: [
      "marketing, design and tech team",
      "integrated business services",
      "digital marketing consulting",
    ],
  },
  {
    title: "تجربة موحدة",
    titleEn: "A unified experience",
    metric: "جهة واحدة",
    metricEn: "One point of contact",
    description:
      "جهة واحدة تتابع مشروعك من الهوية البصرية إلى الموقع إلى خطة التسويق ودعم التشغيل، فلا تحتاج للتنسيق بين عدة مزوّدين أو تكرار شرح مشروعك من جديد لكل جهة جديدة.",
    descriptionEn:
      "One team follows your project from brand identity to website to marketing plan and operational support, so you never have to coordinate between multiple providers or re-explain your project to a new one each time.",
    benefits: [
      "نقطة تواصل واحدة لكل احتياجات مشروعك بدل عدة جهات منفصلة",
      "توفير الوقت المستهلك في التنسيق بين مزوّدين مختلفين",
      "سجل واحد لتاريخ مشروعك يسهّل أي طلب أو تعديل لاحق",
    ],
    benefitsEn: [
      "A single point of contact for everything your project needs, instead of several separate providers",
      "Save the time otherwise spent coordinating between different vendors",
      "One record of your project's history makes any future request or change easier",
    ],
    keywords: ["حلول أعمال متكاملة", "جهة واحدة لكل الخدمات", "شركة حلول أعمال سعودية"],
    keywordsEn: [
      "integrated business solutions",
      "one provider for every service",
      "Saudi business solutions company",
    ],
  },
  {
    title: "ربط التقنية بالتشغيل والتسويق",
    titleEn: "Connecting technology with operations and marketing",
    metric: "منظومة مترابطة",
    metricEn: "One connected system",
    description:
      "الموقع أو النظام التقني لا يعمل بمعزل عن التشغيل والتسويق: نربط الحلول الرقمية بخطة التسويق وأدوات التشغيل اليومي، فتتحول الزيارات والطلبات إلى بيانات ومتابعة فعلية لا أرقام معلّقة.",
    descriptionEn:
      "Your website or system never operates in isolation from operations and marketing: we connect digital solutions to your marketing plan and day-to-day operational tools, turning visits and orders into real data and follow-up, not numbers left hanging.",
    benefits: [
      "أنظمة رقمية مربوطة بخطة التسويق فعليًا لا موقع منفصل عن الحملات",
      "بيانات العملاء والطلبات متاحة لفريق التشغيل مباشرة",
      "أساس تقني قابل للتوسع مع نمو حجم الطلبات والعملاء",
    ],
    benefitsEn: [
      "Digital systems genuinely connected to your marketing plan, not a website separate from your campaigns",
      "Customer and order data available directly to your operations team",
      "A technical foundation that scales as order and customer volume grows",
    ],
    keywords: ["ربط التسويق بالتقنية", "أنظمة تشغيل الأعمال", "حلول رقمية للتسويق"],
    keywordsEn: [
      "connecting marketing with technology",
      "business operations systems",
      "digital solutions for marketing",
    ],
  },
  {
    title: "متابعة واضحة ونتائج قابلة للقياس",
    titleEn: "Clear follow-up and measurable results",
    metric: "تقارير دورية",
    metricEn: "Regular reports",
    description:
      "كل مرحلة من العمل مصحوبة بتقارير دورية وأرقام واضحة، فيعرف صاحب المشروع أين وصل تنفيذ الخطة وما الأثر الفعلي لكل خدمة، بدل انتظار نتائج غير موثّقة على المدى الطويل.",
    descriptionEn:
      "Every stage of the work comes with regular reports and clear numbers, so you always know exactly where execution stands and what impact each service is actually having — instead of waiting on undocumented results over the long run.",
    benefits: [
      "تقارير دورية مبنية على أرقام فعلية لا تقديرات عامة",
      "وضوح كامل في مراحل التنفيذ ومواعيدها",
      "قرارات لاحقة مبنية على بيانات حقيقية من أداء الخطة",
    ],
    benefitsEn: [
      "Regular reports built on real numbers, not general estimates",
      "Full clarity on execution stages and their timelines",
      "Future decisions based on real performance data from the plan",
    ],
    keywords: ["تقارير أداء الأعمال", "قياس نتائج التسويق", "متابعة تنفيذ خطة العمل"],
    keywordsEn: [
      "business performance reports",
      "measuring marketing results",
      "tracking plan execution",
    ],
  },
];

export const processSteps = [
  { no: "01", title: "نفهم مشروعك", desc: "جلسة تعريفية لفهم الوضع الحالي." },
  { no: "02", title: "نحلل احتياجاتك", desc: "قراءة الفجوات والفرص بوضوح." },
  { no: "03", title: "نرتب الأولويات", desc: "ما الذي يستحق أن يبدأ أولًا." },
  { no: "04", title: "نبني خطة العمل", desc: "خطوات ومسؤوليات ومدة واضحة." },
  { no: "05", title: "نتابع التنفيذ والنمو", desc: "متابعة وتحسين بعد الإطلاق." },
];

export const projectStages = [
  {
    id: "idea",
    title: "لدي فكرة",
    services: ["ترتيب الفكرة", "الهوية الأساسية", "صفحة تعريفية أولى", "تحديد الأولويات"],
  },
  {
    id: "launch",
    title: "أستعد للانطلاق",
    services: ["الهوية البصرية الكاملة", "موقع أو متجر", "خطة إطلاق", "أساسيات التشغيل"],
  },
  {
    id: "running",
    title: "أدير مشروعًا قائمًا",
    services: ["تنظيم العمليات", "ترشيح الأنظمة", "تطوير الحضور الرقمي", "دعم الفريق"],
  },
  {
    id: "scale",
    title: "أريد التوسع",
    services: ["قياس الأداء", "خطة نمو تسويقية", "أتمتة المهام", "توسيع الفريق"],
  },
];

export const systems = [
  {
    title: "برامج المحاسبة وإدارة الأعمال",
    desc: "ترشيح الأدوات والتدريب على استخدامها.",
    image: systemAccounting,
    alt: "لوحة برنامج محاسبة على حاسب محمول",
  },
  {
    title: "أنظمة الموارد البشرية",
    desc: "تنظيم بيانات الفريق والإجراءات اليومية.",
    image: systemHr,
    alt: "رجال أعمال سعوديون يراجعون نظام موارد بشرية",
  },
  {
    title: "أنظمة إدارة العملاء",
    desc: "متابعة العملاء والفرص بشكل منظم.",
    image: systemCrm,
    alt: "شاشة نظام إدارة علاقات العملاء في مكتب حديث",
  },
  {
    title: "أدوات التسويق",
    desc: "إدارة الحملات والمحتوى والقياس.",
    image: systemMarketing,
    alt: "تقارير تسويقية على جهاز لوحي وحاسب محمول",
  },
  {
    title: "أنظمة إدارة المشاريع",
    desc: "توزيع المهام ومتابعة التنفيذ.",
    image: systemProjects,
    alt: "رجال أعمال سعوديون أمام لوحة مهام مشاريع",
  },
  {
    title: "حلول التجارة الإلكترونية",
    desc: "بناء وإدارة تجربة البيع الرقمية.",
    image: systemEcommerce,
    alt: "متجر إلكتروني معروض على حاسب محمول",
  },
];

export const contact = {
  whatsapp: "966546688003",
  email: "info@amaalammaj.com",
  phoneDisplay: "+966 54 668 8003",
};

export const serviceOptions = [
  "الدعم الإداري والتشغيلي",
  "التسويق وأبحاث السوق",
  "الذكاء الاصطناعي والحلول الرقمية",
];

export const budgetOptions = [
  "أقل من 10,000 ر.س",
  "10,000 – 30,000 ر.س",
  "30,000 – 70,000 ر.س",
  "أكثر من 70,000 ر.س",
  "غير محدد",
];

export const stats = [
  { value: 250, label: "عميل استفاد من خدماتنا", labelEn: "clients served" },
  { value: 300, label: "مشروع تم دعمه", labelEn: "projects supported" },
  { value: 100, label: "شريك وخبير", labelEn: "partners and experts" },
  { value: 5, label: "سنوات من الخبرة", labelEn: "years of experience" },
];

export const assessmentQuestions = [
  {
    id: "stage",
    q: "ما مرحلة مشروعك؟",
    options: ["لدي فكرة", "أستعد للانطلاق", "مشروع قائم", "أريد التوسع"],
  },
  { id: "brand", q: "هل لديك هوية تجارية؟", options: ["نعم", "جزئيًا", "لا"] },
  { id: "web", q: "هل لديك موقع أو متجر إلكتروني؟", options: ["نعم", "قيد العمل", "لا"] },
  {
    id: "ops",
    q: "كيف تدير عملياتك حاليًا؟",
    options: ["أنظمة منظمة", "جداول وملفات", "بشكل يدوي"],
  },
  { id: "systems", q: "هل تستخدم أنظمة أو برامج إدارية؟", options: ["نعم", "جزئيًا", "لا"] },
  { id: "marketing", q: "هل لديك خطة تسويقية؟", options: ["نعم", "غير مكتملة", "لا"] },
  {
    id: "challenge",
    q: "ما أكبر تحدٍ تواجهه؟",
    options: ["التنظيم", "الحضور الرقمي", "التسويق", "الفريق"],
  },
  {
    id: "priority",
    q: "ما أولويتك خلال الأشهر القادمة؟",
    options: ["الانطلاق", "تحسين التشغيل", "زيادة المبيعات", "التوسع"],
  },
];

/** أعمدة الفوتر انتقلت إلى تركيبة روابط فعلية داخل Footer في closing.tsx. */

export const legalNote =
  "تُقدَّم خدمات الشركة ضمن نطاق حلول الأعمال والدعم التشغيلي والتقني، وتُنفَّذ الأعمال المهنية أو النظامية التي تتطلب تراخيص أو اعتمادات خاصة من خلال الجهات أو المختصين المرخصين وفق الأنظمة واللوائح المعمول بها.";

export const legalNoteEn =
  "The company's services are provided within the scope of business solutions and operational and technical support. Professional or regulated work that requires special licenses or accreditation is carried out through licensed entities or specialists in accordance with applicable laws and regulations.";

/** آراء العملاء انتقلت إلى src/data/testimonials.ts (بنية بيانات مؤقتة صريحة). */

/** أسئلة إضافية تتكيّف مع نوع الخدمة المختارة في نموذج الطلب. */
export const serviceExtraFields: Record<
  string,
  { id: string; label: string; options: string[] }[]
> = {
  "حلول الشركات الناشئة": [
    { id: "brand", label: "هل لديك هوية تجارية؟", options: ["نعم", "جزئيًا", "لا"] },
    { id: "focus", label: "أولويتك الأولى", options: ["ترتيب الفكرة", "الهوية", "أول حضور رقمي"] },
  ],
  "الحلول الرقمية": [
    {
      id: "type",
      label: "نوع المنصة",
      options: ["موقع تعريفي", "متجر إلكتروني", "منصة/تطبيق ويب"],
    },
    {
      id: "status",
      label: "الوضع الحالي",
      options: ["لا يوجد", "قائم ويحتاج تطوير", "قيد التنفيذ"],
    },
  ],
  "حلول التسويق والنمو": [
    {
      id: "channels",
      label: "القنوات المهمة لك",
      options: ["سوشيال ميديا", "إعلانات مدفوعة", "محتوى وSEO", "غير محدد"],
    },
    {
      id: "goal",
      label: "الهدف الأساسي",
      options: ["وعي بالعلامة", "زيادة المبيعات", "عملاء محتملون"],
    },
  ],
  "دعم التنظيم والتشغيل": [
    {
      id: "ops",
      label: "كيف تدير عملياتك حاليًا؟",
      options: ["أنظمة منظمة", "جداول وملفات", "بشكل يدوي"],
    },
    { id: "team", label: "حجم الفريق", options: ["1-5", "6-20", "أكثر من 20"] },
  ],
  "البرامج والأنظمة": [
    {
      id: "need",
      label: "النظام المطلوب",
      options: ["محاسبة", "موارد بشرية", "إدارة عملاء", "إدارة مشاريع", "أخرى"],
    },
    { id: "usage", label: "هل تستخدم نظامًا حاليًا؟", options: ["نعم", "جزئيًا", "لا"] },
  ],
  "الكفاءات والفرق": [
    { id: "role", label: "نوع الكفاءة المطلوبة", options: ["تقنية", "تصميم", "تسويق", "تشغيل"] },
    { id: "mode", label: "نمط التعاون", options: ["دوام كامل", "جزئي", "مشروع محدد"] },
  ],
};
