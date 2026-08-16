import { Link } from "@tanstack/react-router";
import { articleCategories } from "@/data/article-categories";
import { cn } from "@/lib/utils";

/**
 * شريط تصنيفات المقالات — يجعل أرشيف كل تصنيف قابلًا للاكتشاف من /blog ومن
 * صفحات الأرشيف نفسها، ويبني الروابط الداخلية بين التصنيفات.
 * `activeSlug` فارغ في /blog (كل المقالات).
 */
export function ArticleCategoriesNav({ activeSlug }: { activeSlug?: string }) {
  return (
    <nav aria-label="تصنيفات المقالات" className="flex flex-wrap gap-2">
      <Link
        to="/blog"
        className={cn(
          "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
          activeSlug
            ? "border-hairline text-navy/70 hover:border-primary hover:text-primary"
            : "border-primary bg-sky text-primary",
        )}
      >
        كل المقالات
      </Link>
      {articleCategories.map((c) => (
        <Link
          key={c.slug}
          to="/blog/category/$slug"
          params={{ slug: c.slug }}
          className={cn(
            "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
            activeSlug === c.slug
              ? "border-primary bg-sky text-primary"
              : "border-hairline text-navy/70 hover:border-primary hover:text-primary",
          )}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}
