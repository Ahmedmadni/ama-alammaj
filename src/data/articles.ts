/**
 * المقالات — تُدار بالكامل من لوحة التحكم (جدول public.articles). لا يوجد
 * محتوى ثابت/تجريبي هنا: هذا الملف بنية بيانات فقط، والمحتوى الفعلي يُضاف
 * لاحقًا من الإدارة بعد اكتمال استراتيجية المحتوى.
 */
export type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string | null;
  category: string;
  tags: string[];
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type ArticleRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image: string | null;
  category: string;
  tags: string[];
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  seo_title: string | null;
  seo_description: string | null;
};

export function mapArticle(row: ArticleRow): Article {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    content: row.content,
    coverImage: row.cover_image,
    category: row.category,
    tags: row.tags ?? [],
    published: row.published,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
  };
}

export function sortArticlesByDate(list: Article[]): Article[] {
  return [...list].sort((a, b) => {
    const da = a.publishedAt ?? a.createdAt;
    const db = b.publishedAt ?? b.createdAt;
    return new Date(db).getTime() - new Date(da).getTime();
  });
}

/**
 * عدد المقالات في صفحة واحدة — مضاعف ٣ ليملأ شبكة البطاقات (٣ أعمدة) تمامًا،
 * ومصدر واحد تستخدمه /blog وأرشيف التصنيفات وبناء sitemap.
 */
export const ARTICLES_PAGE_SIZE = 9;

const WORDS_PER_MINUTE = 180;

/** وقت قراءة تقديري بالدقائق من عدد الكلمات (يدعم النص العربي بلا تبعية إضافية). */
export function readingTimeMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
