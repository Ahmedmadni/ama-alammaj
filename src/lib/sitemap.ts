import { fetchServiceTaxonomy } from "@/lib/service-taxonomy.functions";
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

export function escapeXml(value: string) {
  return value.replace(
    /[<>&'"]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] ?? c,
  );
}

/**
 * وسم <url> واحد لخريطة الموقع. lastmod يُدرَج فقط عندما يتوفر تاريخ حقيقي —
 * لا يُختلَق تاريخ لمسار لا نملك له تاريخ تعديل موثوقًا (صفحات ثابتة، خدمات،
 * أرشيف تصنيف يجمع مقالات متعددة التواريخ).
 */
export function buildSitemapUrlEntry(path: string, lastmod?: string | null): string {
  const loc = `  <url>\n    <loc>${escapeXml(`${SITE_URL}${path}`)}</loc>`;
  const lastmodTag = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : "";
  return `${loc}${lastmodTag}\n  </url>`;
}

/**
 * يبني sitemap.xml من المسارات الثابتة + صفحات الخدمات + مقالات المدوّنة
 * المنشورة فعليًا (تتحدّث تلقائيًا مع إضافة/حذف/نشر/إلغاء نشر). المقالات غير
 * المنشورة أو المحذوفة مستبعدة تلقائيًا لأن fetchPublicArticles يقرأ فقط
 * الصفوف التي published = true.
 */
export async function buildSitemapXml(): Promise<string> {
  const [pillars, articles] = await Promise.all([fetchServiceTaxonomy(), fetchPublicArticles()]);

  // أرشيف التصنيفات يدخل الخريطة فقط إذا كان يحوي مقالًا منشورًا واحدًا على
  // الأقل — لا تُدرج صفحات أرشيف فارغة (وهي أصلًا noindex في الصفحة نفسها).
  const categorySlugs = [
    ...new Set(
      articles
        .map((a) => categoryForLabel(a.category)?.slug)
        .filter((s): s is string => Boolean(s)),
    ),
  ];

  // مسارات بلا تاريخ تعديل موثوق (لا نستنبطه): الصفحات الثابتة، الخدمات،
  // وأرشيف التصنيفات (يجمع مقالات بتواريخ مختلفة، فلا تاريخ واحد يمثّله).
  // 3 مسارات القطاعات الرئيسية فقط — بلا مراسي الخدمات الفرعية
  // (#sub-service-slug)، فهذه أقسام داخل صفحة واحدة لا صفحات مستقلة.
  const staticUrls = [
    ...staticPaths,
    ...pillars.map((p) => `/solutions/${p.slug}`),
    ...categorySlugs.map((slug) => `/blog/category/${slug}`),
  ];
  // المقالات فقط تحمل lastmod، من تاريخ حقيقي مأخوذ من القاعدة (لا يُختلَق):
  // آخر تعديل إن وُجد، وإلا تاريخ النشر.
  const articleUrls = articles.map((a) => ({
    path: `/blog/${a.slug}`,
    lastmod: a.updatedAt ?? a.publishedAt,
  }));

  const staticEntries = staticUrls.map((path) => buildSitemapUrlEntry(path));
  const articleEntries = articleUrls.map(({ path, lastmod }) =>
    buildSitemapUrlEntry(path, lastmod),
  );
  const entries = [...staticEntries, ...articleEntries].join("\n");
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
