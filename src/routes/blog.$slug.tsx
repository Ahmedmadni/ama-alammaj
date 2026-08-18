import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { ArticleContent } from "@/components/masar/article-content";
import { ArticleCard } from "@/components/masar/blog";
import { fetchPublicArticleBySlug, listPublicArticles } from "@/lib/articles.functions";
import { readingTimeMinutes } from "@/data/articles";
import { categoryForLabel } from "@/data/article-categories";
import { SITE_URL } from "@/data/site";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const article = await fetchPublicArticleBySlug({ data: params.slug });
    if (!article) throw notFound();
    const all = await listPublicArticles();
    const related = all
      .filter((a) => a.id !== article.id && a.category === article.category)
      .slice(0, 3);
    return { article, related };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "المقال غير موجود | AMA BUSINESS SOLUTIONS" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { article } = loaderData;
    const title = `${article.seoTitle || article.title} | AMA BUSINESS SOLUTIONS`;
    const description = article.seoDescription || article.excerpt || article.title;
    const canonical = `${SITE_URL}/blog/${params.slug}`;
    const publishedAt = article.publishedAt ?? article.createdAt;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: canonical },
        ...(article.coverImage ? [{ property: "og:image", content: article.coverImage }] : []),
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: article.title,
            description,
            ...(article.coverImage ? { image: article.coverImage } : {}),
            datePublished: publishedAt,
            dateModified: article.updatedAt,
            author: { "@type": "Organization", name: "AMA BUSINESS SOLUTIONS", url: SITE_URL },
            publisher: { "@type": "Organization", name: "AMA BUSINESS SOLUTIONS", url: SITE_URL },
            mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "المدوّنة", item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: article.title, item: canonical },
            ],
          }),
        },
      ],
    };
  },
  component: ArticlePage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل المقال، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center gap-4 px-4 text-center text-navy">
      <div>
        <p className="text-xl font-bold">هذا المقال غير موجود</p>
        <Link to="/blog" className="mt-3 inline-block text-sm font-semibold text-primary">
          العودة إلى المدوّنة
        </Link>
      </div>
    </div>
  ),
});

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function ArticlePage() {
  const { article, related } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-10 pt-32 lg:pb-14 lg:pt-40">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <nav
              aria-label="مسار التصفح"
              className="mb-4 flex flex-wrap items-center gap-2 text-xs text-navy/60"
            >
              <Link to="/blog" className="hover:text-primary">
                المدوّنة
              </Link>
              <span aria-hidden>/</span>
              <span className="truncate text-navy/40">{article.title}</span>
            </nav>
            {/* التصنيف يقود إلى أرشيفه إن كان تصنيفًا معرّفًا، وإلا يبقى نصًا. */}
            {article.category &&
              (categoryForLabel(article.category) ? (
                <Link
                  to="/blog/category/$slug"
                  params={{ slug: categoryForLabel(article.category)!.slug }}
                  className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  {categoryForLabel(article.category)!.label}
                </Link>
              ) : (
                <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
                  {article.category}
                </span>
              ))}
            <h1 className="mt-4 text-3xl font-extrabold leading-tight text-navy sm:text-4xl lg:text-[2.75rem]">
              {article.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>{formatDate(article.publishedAt ?? article.createdAt)}</span>
              <span aria-hidden>·</span>
              <span>{readingTimeMinutes(article.content)} دقائق قراءة</span>
            </div>
          </div>
        </section>

        {article.coverImage && (
          <div className="mx-auto -mt-6 max-w-4xl px-4 sm:px-6 lg:-mt-8">
            <img
              src={article.coverImage}
              alt={article.title}
              className="aspect-[16/9] w-full rounded-3xl border border-hairline object-cover shadow-soft"
            />
          </div>
        )}

        <article className="py-12 lg:py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <ArticleContent content={article.content} />
          </div>
        </article>

        {related.length > 0 && (
          <section className="border-t border-hairline py-14 lg:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 className="text-xl font-extrabold text-navy sm:text-2xl">مقالات ذات صلة</h2>
              <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </div>
          </section>
        )}

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
