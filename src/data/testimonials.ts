/**
 * آراء العملاء — بيانات مؤقتة للتطوير البصري فقط.
 * isTemporary: true يوضح أنها نماذج توضيحية وليست شهادات عملاء حقيقية موثّقة.
 * البنية جاهزة لاستبدالها لاحقًا ببيانات من قاعدة البيانات دون تغيير المكوّن.
 */
export type Testimonial = {
  id: string;
  quote: string;
  clientName: string;
  clientRole: string;
  service: string;
  isTemporary: true;
};

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    quote:
      "ساعدني فريق AMA على ترتيب أولويات المشروع قبل الإنفاق، وانطلق المتجر بتجربة استخدام واضحة ونتائج ملموسة.",
    clientName: "خالد العتيبي",
    clientRole: "مؤسس متجر إلكتروني",
    service: "الحلول الرقمية",
    isTemporary: true,
  },
  {
    id: "t2",
    quote:
      "التنظيم الذي وضعوه للعمليات وفّر علينا وقتًا كبيرًا، وأصبحت متابعة المهام والفريق أسهل بكثير.",
    clientName: "عبدالله الشمري",
    clientRole: "مدير تشغيل منشأة خدمية",
    service: "دعم التنظيم والتشغيل",
    isTemporary: true,
  },
  {
    id: "t3",
    quote:
      "من الهوية إلى الموقع إلى خطة التسويق، تعاملت مع جهة واحدة فقط ووصلت النتيجة في الوقت المتفق عليه.",
    clientName: "سعود القحطاني",
    clientRole: "رائد أعمال",
    service: "حلول الشركات الناشئة",
    isTemporary: true,
  },
  {
    id: "t4",
    quote:
      "ترشيح الأنظمة المناسبة والتدريب عليها كان نقطة التحول، توقفنا عن العمل بالملفات وبدأنا نقيس أداءنا فعليًا.",
    clientName: "ماجد الدوسري",
    clientRole: "شريك في شركة ناشئة",
    service: "البرامج والأنظمة",
    isTemporary: true,
  },
  {
    id: "t5",
    quote:
      "خطة واضحة وأرقام نتابعها شهريًا، تحسّن العائد من الحملات بعد إعادة ترتيب القنوات والرسائل.",
    clientName: "فهد الحربي",
    clientRole: "مدير تسويق",
    service: "حلول التسويق والنمو",
    isTemporary: true,
  },
];
