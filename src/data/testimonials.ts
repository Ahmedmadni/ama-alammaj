/**
 * آراء العملاء — تُدار الآن من لوحة التحكم (جدول public.testimonials).
 *
 * isTemporary: true يعني نموذج توضيحي وليس شهادة عميل موثّقة. الآراء أدناه
 * هي النسخة الاحتياطية الثابتة نفسها التي نُقلت إلى قاعدة البيانات، وتُستخدم
 * فقط إذا تعذّرت القراءة من القاعدة حتى لا يظهر القسم فارغًا.
 */
export type Testimonial = {
  id: string;
  quote: string;
  clientName: string;
  clientRole: string;
  service: string;
  isTemporary: boolean;
  avatarUrl?: string | null;
  gender?: "male" | "female" | null;
};

/** الصف كما يرد من قاعدة البيانات. */
export type TestimonialRow = {
  id: string;
  client_name: string;
  client_role: string;
  quote: string;
  service: string;
  is_active: boolean;
  is_temporary: boolean;
  sort_order: number;
  avatar_url?: string | null;
  gender?: string | null;
};

export function mergeTestimonial(row: TestimonialRow): Testimonial {
  return {
    id: row.id,
    quote: row.quote,
    clientName: row.client_name,
    clientRole: row.client_role,
    service: row.service,
    isTemporary: row.is_temporary,
    avatarUrl: row.avatar_url ?? null,
    gender: row.gender === "female" ? "female" : row.gender === "male" ? "male" : null,
  };
}

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    quote:
      "ساعدني فريق AMA BUSINESS SOLUTIONS على ترتيب أولويات المشروع قبل الإنفاق، وانطلق المتجر بتجربة استخدام واضحة ونتائج ملموسة.",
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
