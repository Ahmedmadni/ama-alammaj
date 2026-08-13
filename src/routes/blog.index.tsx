import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { ArticleCard } from "@/components/masar/blog";
import { Reveal } from "@/components/masar/section";
import { listPublicArticles } from "@/lib/articles.functions";
import { SITE_URL } from "@/data/site";
import type { Article } from "@/data/articles";

const title = "المدوّنة | شركة العماج AMA — مقالات ونصائح لنمو مشروعك";
const description =
  "مقالات ونصائح من شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) حول التنظيم والتقنية والتسويق ونمو الأعمال.";
const canonical = `${SITE_URL}/blog`;

export const Route = createFileRoute("/blog/")({
  loader: () => listPublicArticles(),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical },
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
            { "@type": "ListItem", position: 2, name: "المدوّنة", item: canonical },
          ],
        }),
      },
    ],
  }),
  component: BlogIndexPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل المدوّنة، حاول التحديث.
    </div>
  ),
});

function BlogIndexPage() {
  const articles = Route.useLoaderData() as Article[];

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
          </div>
        </section>

        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            {articles.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                لا توجد مقالات منشورة بعد — تابعونا قريبًا.
              </p>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {articles.map((a, i) => (
                  <Reveal key={a.id} delay={(i % 3) * 0.05}>
                    <ArticleCard article={a} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </section>

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
