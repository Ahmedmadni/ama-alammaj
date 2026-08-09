import ahmedelmadni from "@/assets/portfolio/ahmedelmadni.jpg.asset.json";
import ayaelmadni from "@/assets/portfolio/ayaelmadni.jpg.asset.json";
import madniRealstate from "@/assets/portfolio/madni-realstate.jpg.asset.json";
import kidzy from "@/assets/portfolio/kidzy.jpg.asset.json";
import snipFgYzOn from "@/assets/portfolio/snip-fgYzOn.jpg.asset.json";
import snipJ2MmTd from "@/assets/portfolio/snip-j2MmTd.jpg.asset.json";
import snipE8XerW from "@/assets/portfolio/snip-e8XerW.jpg.asset.json";
import snipVM2vjq from "@/assets/portfolio/snip-vM2vjq.jpg.asset.json";
import snipC2GDHj from "@/assets/portfolio/snip-C2GDHj.jpg.asset.json";
import snipA1cCDY from "@/assets/portfolio/snip-A1cCDY.jpg.asset.json";
import snip4EkjsC from "@/assets/portfolio/snip-4EkjsC.jpg.asset.json";
import snipSXeypV from "@/assets/portfolio/snip-SXeypV.jpg.asset.json";

/**
 * بنية بيانات الأعمال — منفصلة تمامًا عن الواجهة وجاهزة للربط بلوحة تحكم أو CMS.
 * previewImage = null يعني عدم توفر لقطة للموقع (تُعرض معاينة بديلة أنيقة).
 */
export type Project = {
  id: string;
  title: string;
  url: string;
  previewImage: string | null;
  category: string;
  description: string;
  featured: boolean;
  order: number;
  tags: string[];
};

export const projects: Project[] = [
  {
    id: "ahmedelmadni",
    title: "أحمد المدني",
    url: "https://ahmedelmadni.com",
    previewImage: ahmedelmadni.url,
    category: "موقع شخصي",
    description: "موقع تعريفي احترافي بهوية واضحة وتجربة تصفح مباشرة.",
    featured: true,
    order: 1,
    tags: ["تصميم", "تطوير"],
  },
  {
    id: "ayaelmadni",
    title: "د. آية المدني",
    url: "https://ayaelmadni.online",
    previewImage: ayaelmadni.url,
    category: "موقع خدمات",
    description: "موقع خدمات طبية بواجهة هادئة ومسار حجز وتواصل واضح.",
    featured: true,
    order: 2,
    tags: ["تصميم", "تطوير"],
  },
  {
    id: "madni-realstate",
    title: "مدني العقارية",
    url: "https://madni-realstate.online",
    previewImage: madniRealstate.url,
    category: "موقع عقاري",
    description: "عرض عقاري منظم مع تصفح سلس ومسار تواصل مباشر.",
    featured: true,
    order: 3,
    tags: ["عقار", "تطوير"],
  },
  {
    id: "kidzy",
    title: "كيدزي",
    url: "https://kidzy.life",
    previewImage: kidzy.url,
    category: "منصة أطفال",
    description: "منصة محتوى موجّهة للأطفال والأسر بواجهة مرحة وسهلة.",
    featured: true,
    order: 4,
    tags: ["منصة", "تجربة مستخدم"],
  },
  {
    id: "alwajahat",
    title: "الوجاهات",
    url: "https://alwajahat.com",
    previewImage: null,
    category: "موقع أعمال",
    description: "تصميم وتطوير موقع إلكتروني.",
    featured: true,
    order: 5,
    tags: ["أعمال"],
  },
  {
    id: "snip-fgYzOn",
    title: "رصد",
    url: "https://snip.sa/fgYzOn",
    previewImage: snipFgYzOn.url,
    category: "منصة رقمية",
    description: "منصة رقمية بواجهة عربية بسيطة ولوحة استخدام واضحة.",
    featured: false,
    order: 6,
    tags: ["منصة"],
  },
  {
    id: "snip-j2MmTd",
    title: "بائعة السعادة",
    url: "https://snip.sa/j2MmTd",
    previewImage: snipJ2MmTd.url,
    category: "متجر إلكتروني",
    description: "متجر إلكتروني لعرض المنتجات والخدمات بتجربة شراء مباشرة.",
    featured: false,
    order: 7,
    tags: ["تجارة إلكترونية"],
  },
  {
    id: "snip-e8XerW",
    title: "MemoFlow",
    url: "https://snip.sa/e8XerW",
    previewImage: snipE8XerW.url,
    category: "منصة رقمية",
    description: "منصة رقمية لتنظيم المحتوى والملاحظات بواجهة نظيفة.",
    featured: false,
    order: 8,
    tags: ["منصة"],
  },
  {
    id: "snip-vM2vjq",
    title: "منصة تعليمية",
    url: "https://snip.sa/vM2vjq",
    previewImage: snipVM2vjq.url,
    category: "منصة تعليمية",
    description: "منصة تعليمية تعرض المواد والمسارات بشكل منظم.",
    featured: false,
    order: 9,
    tags: ["تعليم"],
  },
  {
    id: "snip-C2GDHj",
    title: "Pixoria",
    url: "https://snip.sa/C2GDHj",
    previewImage: snipC2GDHj.url,
    category: "منصة رقمية",
    description: "منصة رقمية لمعالجة وتوليد المحتوى البصري.",
    featured: false,
    order: 10,
    tags: ["منصة"],
  },
  {
    id: "snip-1lWSFH",
    title: "مشروع رقمي",
    url: "https://snip.sa/1lWSFH",
    previewImage: null,
    category: "تصميم وتطوير موقع إلكتروني",
    description: "تجربة رقمية ضمن أعمالنا.",
    featured: false,
    order: 11,
    tags: ["تطوير"],
  },
  {
    id: "snip-A1cCDY",
    title: "CineAI Camera Pro",
    url: "https://snip.sa/A1cCDY",
    previewImage: snipA1cCDY.url,
    category: "منصة رقمية",
    description: "واجهة رقمية لتجربة تصوير وإنتاج بصري متقدمة.",
    featured: false,
    order: 12,
    tags: ["منصة"],
  },
  {
    id: "snip-4EkjsC",
    title: "مكتبة نور",
    url: "https://snip.sa/4EkjsC",
    previewImage: snip4EkjsC.url,
    category: "متجر إلكتروني",
    description: "متجر إلكتروني لعرض المنتجات وتسهيل الطلب.",
    featured: false,
    order: 13,
    tags: ["تجارة إلكترونية"],
  },
  {
    id: "snip-SXeypV",
    title: "ALTR°",
    url: "https://snip.sa/SXeypV",
    previewImage: snipSXeypV.url,
    category: "متجر إلكتروني",
    description: "متجر إلكتروني بهوية بصرية عصرية وتجربة تصفح مركّزة.",
    featured: false,
    order: 14,
    tags: ["تجارة إلكترونية", "هوية"],
  },
];

export const featuredProjects = projects.filter((p) => p.featured);
export const projectCategories = Array.from(new Set(projects.map((p) => p.category)));
