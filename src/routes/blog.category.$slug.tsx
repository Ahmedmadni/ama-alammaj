import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { ArticleCard } from "@/components/masar/blog";
import { ArticleCategoriesNav } from "@/components/masar/article-categories-nav";
import { Pagination, pageLinkClass, pageLinkDisabledClass } from "@/components/masar/pagination";
import { Reveal } from "@/components/masar/section";
import { listPublicArticlesPage } from "@/lib/articles.functions";
import { ARTICLES_PAGE_SIZE } from "@/data/articles";
import { categoryBySlug, labelsForCategory } from "@/data/article-categories";
import { SITE_URL } from "@/data/site";

/** `page` اختياري: الصفحة الأولى بلا معامل فلا ينشأ عنوانان لنفس المحتوى. */
type CategorySearch = { page?: number };

const canonicalFor = (slug: string, page: number) =>
  page > 1 ? `${SITE_URL}/blog/category/${slug}?page=${page}` : `${SITE_URL}/blog/category/${slug}`;

export const Route = createFileRoute("/blog/category/$slug")({
  validateSearch: (search: Record<string, unknown>): CategorySearch => {
    const raw = Number(search["page"]);
    return Number.isFinite(raw) && raw > 1 ? { page: Math.floor(raw) } : {};
  },
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ params, deps }) => {
    // تصنيف غير معرّف = مسار غير موجود، فلا تُنشأ صفحات أرشيف عشوائية.
    const category = categoryBySlug(params.slug);
    if (!category) throw notFound();
    const result = await listPublicArticlesPage({
      data: {
        page: deps.page,
        pageSize: ARTICLES_PAGE_SIZE,
        categories: labelsForCategory(category),
      },
    });
    // صفحة خارج النطاق (page > pageCount) لا تُعرض كصفحة فارغة قابلة
    // للفهرسة — بل 404. لا يمسّ هذا حالة "تصنيف بلا مقالات بعد" (page=1
    // مع total=0)، التي تبقى noindex,follow كما هي.
    const pageCount = Math.max(1, Math.ceil(result.total / ARTICLES_PAGE_SIZE));
    if (deps.page > 1 && deps.page > pageCount) throw notFound();
    return { ...result, page: deps.page, category };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "التصنيف غير موجود | AMA BUSINESS SOLUTIONS" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { category, total, page } = loaderData;
    const title =
      page > 1
        ? `${category.label} | مدوّنة AMA BUSINESS SOLUTIONS — صفحة ${page}`
        : `${category.label} | مدوّنة AMA BUSINESS SOLUTIONS`;
    const canonical = canonicalFor(params.slug, page);
    return {
      meta: [
        { title },
        { name: "description", content: category.description },
        { property: "og:title", content: title },
        { property: "og:description", content: category.description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:locale", content: "ar_SA" },
        { name: "twitter:card", content: "summary_large_image" },
        // أرشيف بلا مقالات منشورة لا يُفهرَس حتى لا تُنشأ صفحة هزيلة،
        // مع إبقاء follow ليواصل الزاحف عبور الروابط الداخلية.
        ...(total === 0 ? [{ name: "robots", content: "noindex, follow" }] : []),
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
              {
                "@type": "ListItem",
                position: 3,
                name: category.label,
                item: canonicalFor(params.slug, 1),
              },
            ],
          }),
        },
      ],
    };
  },
  component: CategoryArchivePage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل التصنيف، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center gap-4 px-4 text-center text-navy">
      <div>
        <p className="text-xl font-bold">هذا التصنيف غير موجود</p>
        <Link to="/blog" className="mt-3 inline-block text-sm font-semibold text-primary">
          العودة إلى المدوّنة
        </Link>
      </div>
    </div>
  ),
});

function CategoryArchivePage() {
  const { items, total, page, category } = Route.useLoaderData();
  const pageCount = Math.max(1, Math.ceil(total / ARTICLES_PAGE_SIZE));

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <nav
              aria-label="مسار التصفح"
              className="mb-4 flex flex-wrap items-center gap-2 text-xs text-navy/60"
            >
              <Link to="/blog" className="hover:text-primary">
                المدوّنة
              </Link>
              <span aria-hidden>/</span>
              <span className="text-navy/40">{category.label}</span>
            </nav>
            <h1 className="max-w-2xl text-3xl font-semibold leading-tight text-navy sm:text-4xl lg:text-[2.5rem]">
              {category.label}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              {category.description}
            </p>
            <div className="mt-7">
              <ArticleCategoriesNav activeSlug={category.slug} />
            </div>
          </div>
        </section>

        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            {items.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-hairline bg-background p-10 text-center">
                <p className="text-sm text-muted-foreground">
                  لا توجد مقالات منشورة في هذا التصنيف بعد.
                </p>
                <Link
                  to="/blog"
                  className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
                >
                  تصفّح كل المقالات
                </Link>
              </div>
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
                        to="/blog/category/$slug"
                        params={{ slug: category.slug }}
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
                      <Link
                        to="/blog/category/$slug"
                        params={{ slug: category.slug }}
                        search={{ page: page + 1 }}
                        className={pageLinkClass}
                      >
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
