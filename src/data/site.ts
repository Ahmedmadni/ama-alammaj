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

export const nav = [
  { label: "الرئيسية", to: "/" as const },
  { label: "أعمالنا", to: "/portfolio" as const },
];

export const navAnchors = [
  { label: "من نحن", href: "/#why-us" },
  { label: "الحلول", href: "/#solutions" },
  { label: "مراحل النمو", href: "/#journey" },
  { label: "البرامج والأنظمة", href: "/#systems" },
  { label: "المعرفة", href: "/#assessment" },
  { label: "طلب خدمة", href: "/#request" },
];

export const trustStrip = [
  { title: "حلول متكاملة", desc: "منظومة واحدة بدل تعدد الجهات" },
  { title: "تجربة مخصصة", desc: "حسب مرحلة مشروعك واحتياجه" },
  { title: "فريق وخبرات متنوعة", desc: "تقنية وتصميم وتسويق وتشغيل" },
  { title: "دعم مستمر للنمو", desc: "متابعة واضحة بعد التنفيذ" },
];

export const challenges = [
  "تعدد مزودي الخدمات",
  "صعوبة اختيار الحلول",
  "عدم وضوح الأولويات",
  "ضعف التنظيم",
  "تشتت الجهود التسويقية",
  "صعوبة بناء فريق مناسب",
];

export const solutions = [
  {
    id: "startups",
    title: "حلول الشركات الناشئة",
    desc: "بناء أساس منظم للانطلاق: الهوية، الحضور الرقمي، وترتيب الخطوات الأولى.",
    icon: "rocket",
    image: solutionStartups,
  },
  {
    id: "digital",
    title: "الحلول الرقمية",
    desc: "مواقع ومتاجر ومنصات بتجربة استخدام واضحة وأداء سريع.",
    icon: "monitor",
    image: solutionDigital,
  },
  {
    id: "marketing",
    title: "حلول التسويق والنمو",
    desc: "توجيه الجهود التسويقية نحو أولويات واضحة ونتائج قابلة للقياس.",
    icon: "trending",
    image: solutionMarketing,
  },
  {
    id: "ops",
    title: "دعم التنظيم والتشغيل",
    desc: "ترتيب العمليات اليومية وتوثيق المسارات لتقليل التشتت.",
    icon: "settings",
    image: solutionOps,
  },
  {
    id: "systems",
    title: "البرامج والأنظمة",
    desc: "ترشيح الأدوات المناسبة والتدريب عليها قبل الاستثمار فيها.",
    icon: "layers",
    image: solutionSystems,
  },
  {
    id: "teams",
    title: "الكفاءات والفرق",
    desc: "تنسيق الاحتياج من الكفاءات وربطه بمتطلبات المرحلة.",
    icon: "users",
    image: solutionTeams,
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
  { title: "فهم شامل لرحلة المشروع", metric: "من الفكرة إلى التوسع" },
  { title: "حلول مرنة حسب المرحلة", metric: "بلا باقات جامدة" },
  { title: "فريق متعدد التخصصات", metric: "تقنية · تصميم · تسويق" },
  { title: "تجربة موحدة", metric: "جهة واحدة" },
  { title: "ربط التقنية بالتشغيل والتسويق", metric: "منظومة مترابطة" },
  { title: "متابعة واضحة ونتائج قابلة للقياس", metric: "تقارير دورية" },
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
  whatsapp: "966500000000",
  email: "info@masar.sa",
  phoneDisplay: "+966 50 000 0000",
};

export const serviceOptions = [
  "حلول الشركات الناشئة",
  "الحلول الرقمية (موقع/متجر)",
  "حلول التسويق والنمو",
  "دعم التنظيم والتشغيل",
  "البرامج والأنظمة",
  "الكفاءات والفرق",
];

export const budgetOptions = [
  "أقل من 10,000 ر.س",
  "10,000 – 30,000 ر.س",
  "30,000 – 70,000 ر.س",
  "أكثر من 70,000 ر.س",
  "غير محدد",
];

export const stats = [
  { value: 250, label: "عميل استفاد من خدماتنا" },
  { value: 300, label: "مشروع تم دعمه" },
  { value: 100, label: "شريك وخبير" },
  { value: 5, label: "سنوات من الخبرة" },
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

export const footerColumns = [
  { title: "الشركة", links: ["من نحن", "قصتنا", "فريقنا", "شركاؤنا"] },
  {
    title: "الحلول",
    links: [
      "حلول الشركات الناشئة",
      "الحلول الرقمية",
      "حلول التسويق والنمو",
      "دعم التنظيم والتشغيل",
    ],
  },
  { title: "مراحل النمو", links: ["ابدأ", "نظّم", "انطلق", "نمُ"] },
  { title: "المعرفة", links: ["المقالات", "الأدلة", "الأسئلة الشائعة"] },
];

export const legalNote =
  "تُقدَّم خدمات الشركة ضمن نطاق حلول الأعمال والدعم التشغيلي والتقني، وتُنفَّذ الأعمال المهنية أو النظامية التي تتطلب تراخيص أو اعتمادات خاصة من خلال الجهات أو المختصين المرخصين وفق الأنظمة واللوائح المعمول بها.";
