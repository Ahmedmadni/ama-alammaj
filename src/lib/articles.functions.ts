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
