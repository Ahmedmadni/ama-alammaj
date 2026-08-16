import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { mapArticle, sortArticlesByDate, type Article, type ArticleRow } from "@/data/articles";

const SELECT =
  "id, slug, title, excerpt, content, cover_image, category, tags, published, published_at, created_at, updated_at, seo_title, seo_description";

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/**
 * منطق القراءة الفعلي بلا غلاف createServerFn — يُستخدم من مسارات الصفحات
 * (عبر listPublicArticles أدناه) ومن نقاط خادم أخرى خارج موجّه TanStack Start
 * (بناء sitemap.xml في src/server.ts) لا تتوفر فيها سياق الـ AsyncLocalStorage
 * الذي يتطلبه createServerFn. لا يوجد محتوى ثابت بديل يصح اختلاقه هنا؛ عند
 * الخطأ نُرجع قائمة فارغة بدل إسقاط الصفحة، على نفس نمط المشاريع/الخدمات.
 */
export async function fetchPublicArticles(): Promise<Article[]> {
  try {
    const supabase = publicClient();
    const { data, error } = await supabase
      .from("articles")
      .select(SELECT)
      .eq("published", true)
      .order("published_at", { ascending: false });
    if (error || !data) return [];
    return sortArticlesByDate((data as ArticleRow[]).map(mapArticle));
  } catch {
    return [];
  }
}

/** المقالات المنشورة العامة (تعمل أثناء التوليد المسبق). */
export const listPublicArticles = createServerFn({ method: "GET" }).handler(fetchPublicArticles);

export type ArticlesPage = { items: Article[]; total: number };

export type ArticlesPageInput = {
  page: number;
  pageSize: number;
  /** صياغات التصنيف المقبولة؛ فارغة أو غير محددة = كل التصنيفات. */
  categories?: string[];
};

/**
 * صفحة واحدة من المقالات المنشورة — تجلب صفوف الصفحة المطلوبة فقط بدل تحميل
 * كل المقالات، فتبقى /blog وأرشيف التصنيفات ثابتة التكلفة مهما نما المحتوى.
 * الترتيب يتم في قاعدة البيانات لأن الترتيب على مستوى الصفحة الواحدة لا يكفي.
 */
export async function fetchPublicArticlesPage(input: ArticlesPageInput): Promise<ArticlesPage> {
  try {
    const supabase = publicClient();
    const from = Math.max(0, (input.page - 1) * input.pageSize);
    let query = supabase.from("articles").select(SELECT, { count: "exact" }).eq("published", true);
    if (input.categories && input.categories.length > 0) {
      query = query.in("category", input.categories);
    }
    const { data, error, count } = await query
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(from, from + input.pageSize - 1);
    if (error || !data) return { items: [], total: 0 };
    return { items: (data as ArticleRow[]).map(mapArticle), total: count ?? 0 };
  } catch {
    return { items: [], total: 0 };
  }
}

export const listPublicArticlesPage = createServerFn({ method: "GET" })
  .validator((input: ArticlesPageInput) => input)
  .handler(({ data }) => fetchPublicArticlesPage(data));

/** مقال منشور واحد حسب الـ slug، أو null إن لم يوجد/لم يُنشر بعد. */
export const fetchPublicArticleBySlug = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }): Promise<Article | null> => {
    try {
      const supabase = publicClient();
      const { data, error } = await supabase
        .from("articles")
        .select(SELECT)
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle();
      if (error || !data) return null;
      return mapArticle(data as ArticleRow);
    } catch {
      return null;
    }
  });
