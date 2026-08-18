import { Link } from "@tanstack/react-router";
import type { Article } from "@/data/articles";
import type { ArticleCategory } from "@/data/article-categories";
import { ArticleCard } from "./blog";
import { Reveal } from "./section";

/**
 * مقالات ذات صلة بخدمة معيّنة — تُغلق حلقة الربط الداخلي
 * خدمة → مقالات → طلب، على غرار مقال → تصنيف الموجودة أصلًا.
 * لا مصدر بيانات جديد: articles تأتي من نفس نظام المقالات المنشورة
 * (fetchPublicArticlesPage) مفلترة بتصنيف الخدمة الحالية.
 */
export function RelatedArticles({
  articles,
  category,
}: {
  articles: Article[];
  category: ArticleCategory;
}) {
  if (articles.length === 0) return null;

  return (
    <section className="border-t border-hairline bg-mist py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                مقالات ذات صلة
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                محتوى من مدوّنة AMA BUSINESS SOLUTIONS حول {category.label} يساعدك على فهم الخطوة
                التالية.
              </p>
            </div>
            <Link
              to="/blog/category/$slug"
              params={{ slug: category.slug }}
              className="shrink-0 text-sm font-semibold text-primary hover:underline"
            >
              كل مقالات {category.label} ←
            </Link>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
