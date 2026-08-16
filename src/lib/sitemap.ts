import { fetchPublicServices } from "@/lib/services.functions";
import { fetchPublicArticles } from "@/lib/articles.functions";
import { categoryForLabel } from "@/data/article-categories";
import { SITE_URL } from "@/data/site";

/**
 * المسارات الثابتة القابلة للفهرسة. لا تشمل لوحة التحكم أو تسجيل الدخول
 * أو أي مسار noindex.
 */
const staticPaths = [
  "/",
  "/solutions",
  "/portfolio",
  "/systems",
  "/service-scope",
  "/why-us",
  "/request",
  "/privacy",
  "/terms",
  "/blog",
];

function escapeXml(value: string) {
  return value.replace(
    /[<>&'"]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] ?? c,
  );
}

/**
 * يبني sitemap.xml من المسارات الثابتة + صفحات الخدمات + مقالات المدوّنة
 * المنشورة فعليًا (تتحدّث تلقائيًا مع إضافة/حذف/نشر/إلغاء نشر). المقالات غير
 * المنشورة أو المحذوفة مستبعدة تلقائيًا لأن fetchPublicArticles يقرأ فقط
 * الصفوف التي published = true.
 */
export async function buildSitemapXml(): Promise<string> {
  const [services, articles] = await Promise.all([fetchPublicServices(), fetchPublicArticles()]);

  // أرشيف التصنيفات يدخل الخريطة فقط إذا كان يحوي مقالًا منشورًا واحدًا على
  // الأقل — لا تُدرج صفحات أرشيف فارغة (وهي أصلًا noindex في الصفحة نفسها).
  const categorySlugs = [
    ...new Set(
      articles
        .map((a) => categoryForLabel(a.category)?.slug)
        .filter((s): s is string => Boolean(s)),
    ),
  ];

  const urls = [
    ...staticPaths,
    ...services.map((s) => `/solutions/${s.id}`),
    ...categorySlugs.map((slug) => `/blog/category/${slug}`),
    ...articles.map((a) => `/blog/${a.slug}`),
  ];
  const entries = urls
    .map((path) => `  <url>\n    <loc>${escapeXml(`${SITE_URL}${path}`)}</loc>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

/**
 * يبني robots.txt من نفس SITE_URL المركزي، حتى يبقى سطر Sitemap متزامنًا مع
 * النطاق الفعلي دون تعديل أكثر من ملف واحد عند ربط النطاق الدائم لاحقًا.
 */
export function buildRobotsTxt(): string {
  return [
    "User-agent: Googlebot",
    "Allow: /",
    "",
    "User-agent: Bingbot",
    "Allow: /",
    "",
    "User-agent: Twitterbot",
    "Allow: /",
    "",
    "User-agent: facebookexternalhit",
    "Allow: /",
    "",
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
}
