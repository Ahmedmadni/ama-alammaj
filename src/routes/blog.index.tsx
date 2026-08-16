import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { ArticleCard } from "@/components/masar/blog";
import { ArticleCategoriesNav } from "@/components/masar/article-categories-nav";
import { Pagination, pageLinkClass, pageLinkDisabledClass } from "@/components/masar/pagination";
import { Reveal } from "@/components/masar/section";
import { listPublicArticlesPage } from "@/lib/articles.functions";
import { ARTICLES_PAGE_SIZE } from "@/data/articles";
import { SITE_URL } from "@/data/site";

const baseTitle = "المدوّنة | شركة العماج AMA — مقالات ونصائح لنمو مشروعك";
const baseDescription =
  "مقالات ونصائح من شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) حول التنظيم والتقنية والتسويق ونمو الأعمال.";

/** الصفحة الأولى بلا معامل، والصفحات التالية بمعامل ?page=N قابل للزحف. */
const canonicalFor = (page: number) =>
  page > 1 ? `${SITE_URL}/blog?page=${page}` : `${SITE_URL}/blog`;

/** `page` اختياري: الصفحة الأولى بلا معامل فلا ينشأ عنوانان لنفس المحتوى. */
type BlogSearch = { page?: number };

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): BlogSearch => {
    const raw = Number(search["page"]);
    return Number.isFinite(raw) && raw > 1 ? { page: Math.floor(raw) } : {};
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ deps }) => {
    const result = await listPublicArticlesPage({
      data: { page: deps.page, pageSize: ARTICLES_PAGE_SIZE },
    });
    // صفحة خارج النطاق (page > pageCount) لا تُعرض كصفحة فارغة قابلة
    // للفهرسة — بل 404، حتى لا تُوهم محركات البحث بعدم وجود محتوى أصلًا.
    const pageCount = Math.max(1, Math.ceil(result.total / ARTICLES_PAGE_SIZE));
    if (deps.page > 1 && deps.page > pageCount) throw notFound();
    return { ...result, page: deps.page };
  },
  head: ({ loaderData }) => {
    const page = loaderData?.page ?? 1;
    const title = page > 1 ? `${baseTitle} — صفحة ${page}` : baseTitle;
    const description =
      page > 1 ? `${baseDescription} الصفحة ${page} من المقالات المنشورة.` : baseDescription;
    const canonical = canonicalFor(page);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:locale", content: "ar_SA" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "المدوّنة", item: `${SITE_URL}/blog` },
            ],
          }),
        },
      ],
    };
  },
  component: BlogIndexPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل المدوّنة، حاول التحديث.
    </div>
  ),
});

function BlogIndexPage() {
  const { items, total, page } = Route.useLoaderData();
  const pageCount = Math.max(1, Math.ceil(total / ARTICLES_PAGE_SIZE));

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              المدوّنة
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight text-navy sm:text-4xl lg:text-5xl">
              مقالات ونصائح لنمو مشروعك
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              محتوى عملي حول التنظيم والتقنية والتسويق، من فريق شركة العماج AMA.
            </p>
            <div className="mt-7">
              <ArticleCategoriesNav />
            </div>
          </div>
        </section>

        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                لا توجد مقالات منشورة بعد — تابعونا قريبًا.
              </p>
            ) : (
              <>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((a, i) => (
                    <Reveal key={a.id} delay={(i % 3) * 0.05}>
                      <ArticleCard article={a} />
                    </Reveal>
                  ))}
                </div>
                <Pagination
                  page={page}
                  pageCount={pageCount}
                  prev={
                    page > 1 ? (
                      <Link
                        to="/blog"
                        search={page - 1 > 1 ? { page: page - 1 } : {}}
                        className={pageLinkClass}
                      >
                        السابق
                      </Link>
                    ) : (
                      <span className={pageLinkDisabledClass}>السابق</span>
                    )
                  }
                  next={
                    page < pageCount ? (
                      <Link to="/blog" search={{ page: page + 1 }} className={pageLinkClass}>
                        التالي
                      </Link>
                    ) : (
                      <span className={pageLinkDisabledClass}>التالي</span>
                    )
                  }
                />
              </>
            )}
          </div>
        </section>

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
