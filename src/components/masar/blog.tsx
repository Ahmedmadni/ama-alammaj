import { Link } from "@tanstack/react-router";
import type { Article } from "@/data/articles";
import { readingTimeMinutes } from "@/data/articles";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** بطاقة مقال — نفس لغة تصميم بطاقات الأعمال/الخدمات (إطار موحّد، ظل ناعم، هوفر خفيف). */
export function ArticleCard({ article }: { article: Article }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: article.slug }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft transition-shadow hover:shadow-lift"
    >
      <div className="aspect-[16/10] w-full overflow-hidden bg-sky">
        {article.coverImage ? (
          <img
            src={article.coverImage}
            alt={article.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="mesh-blue grid h-full w-full place-items-center">
            <span className="rounded-full bg-background/80 px-4 py-2 text-xs font-semibold text-primary">
              {article.category || "مقال"}
            </span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {article.category && (
          <span className="inline-flex w-fit rounded-full bg-sky px-3 py-1 text-[11px] font-semibold text-primary">
            {article.category}
          </span>
        )}
        <h3 className="text-lg font-bold text-navy">{article.title}</h3>
        {article.excerpt && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {article.excerpt}
          </p>
        )}
        <div className="mt-auto flex items-center gap-2 pt-4 text-xs text-muted-foreground">
          <span>{formatDate(article.publishedAt ?? article.createdAt)}</span>
          <span aria-hidden>·</span>
          <span>{readingTimeMinutes(article.content)} د قراءة</span>
        </div>
      </div>
    </Link>
  );
}
