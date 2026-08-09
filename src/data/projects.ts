export type Project = {
  id: string;
  title: string;
  url: string;
  previewImage: string;
  category: string;
  description: string;
  featured: boolean;
  order: number;
  tags: string[];
};

// بيانات الأعمال منفصلة عن الواجهة وجاهزة للربط بـ CMS لاحقًا.
// لا تُضاف معلومات غير مؤكدة عن العملاء أو النتائج.
const shot = (name: string) => `/portfolio/${name}.jpg`;

export const projects: Project[] = [
  {
    id: "ahmedelmadni",
    title: "ahmedelmadni.com",
    url: "https://ahmedelmadni.com",
    previewImage: shot("ahmedelmadni"),
    category: "موقع شخصي",
    description: "تصميم وتطوير موقع إلكتروني بهوية بصرية واضحة وتجربة تصفح مباشرة.",
    featured: true,
    order: 1,
    tags: ["تصميم", "تطوير"],
  },
  {
    id: "ayaelmadni",
    title: "ayaelmadni.online",
    url: "https://ayaelmadni.online",
    previewImage: shot("ayaelmadni"),
    category: "موقع شخصي",
    description: "تصميم وتطوير موقع إلكتروني بواجهة بسيطة وسريعة الاستجابة.",
    featured: true,
    order: 2,
    tags: ["تصميم", "تطوير"],
  },
  {
    id: "madni-realstate",
    title: "madni-realstate.online",
    url: "https://madni-realstate.online",
    previewImage: shot("madni-realstate"),
    category: "موقع عقاري",
    description: "منصة عرض عقاري مع تنظيم واضح للمحتوى ومسار تواصل مباشر.",
    featured: true,
    order: 3,
    tags: ["عقار", "تطوير"],
  },
  {
    id: "kidzy",
    title: "kidzy.life",
    url: "https://kidzy.life",
    previewImage: shot("kidzy"),
    category: "منصة أطفال",
    description: "تجربة رقمية موجّهة للأطفال والأسر بواجهة مرحة وسهلة الاستخدام.",
    featured: true,
    order: 4,
    tags: ["منصة", "تجربة مستخدم"],
  },
  {
    id: "alwajahat",
    title: "alwajahat.com",
    url: "https://alwajahat.com",
    previewImage: shot("alwajahat"),
    category: "موقع أعمال",
    description: "موقع أعمال يعرض الخدمات والهوية بشكل منظم واحترافي.",
    featured: true,
    order: 5,
    tags: ["أعمال", "تطوير"],
  },
  ...[
    "fgYzOn",
    "j2MmTd",
    "e8XerW",
    "vM2vjq",
    "C2GDHj",
    "1lWSFH",
    "A1cCDY",
    "4EkjsC",
    "SXeypV",
  ].map((code, i) => ({
    id: `snip-${code}`,
    title: `مشروع رقمي ${String(i + 1).padStart(2, "0")}`,
    url: `https://snip.sa/${code}`,
    previewImage: shot(`snip-${code}`),
    category: "تصميم وتطوير موقع إلكتروني",
    description: "تجربة رقمية تم تصميمها وتطويرها ضمن أعمالنا.",
    featured: false,
    order: 6 + i,
    tags: ["تصميم", "تطوير"],
  })),
];

export const featuredProjects = projects.filter((p) => p.featured);
export const projectCategories = Array.from(new Set(projects.map((p) => p.category)));
