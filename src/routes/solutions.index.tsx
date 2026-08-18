import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { SolutionCard } from "@/components/masar/sections";
import { listPublicServices } from "@/lib/services.functions";
import { SITE_URL } from "@/data/site";
import type { Service } from "@/data/services";

const title = "الحلول | AMA BUSINESS SOLUTIONS — حلول أعمال ونمو متكاملة";
const description =
  "حلول AMA BUSINESS SOLUTIONS: الشركات الناشئة، الحلول الرقمية، التسويق والنمو، التنظيم والتشغيل، البرامج والأنظمة، والكفاءات والفرق.";
const canonical = `${SITE_URL}/solutions`;

export const Route = createFileRoute("/solutions/")({
  loader: () => listPublicServices(),
  head: ({ loaderData }) => ({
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
          "@type": "CollectionPage",
          name: title,
          description,
          url: canonical,
          inLanguage: "ar",
          mainEntity: {
            "@type": "ItemList",
            name: "حلول AMA BUSINESS SOLUTIONS",
            itemListElement: ((loaderData ?? []) as Service[]).map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Service",
                name: s.title,
                description: s.desc,
                url: `${SITE_URL}/solutions/${s.id}`,
              },
            })),
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "الحلول", item: canonical },
          ],
        }),
      },
    ],
  }),
  component: SolutionsPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">الصفحة غير موجودة</div>
  ),
});

function SolutionsPage() {
  const services = Route.useLoaderData() as Service[];
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              الحلول
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight text-navy sm:text-4xl lg:text-[2.5rem]">
              حلول مترابطة تغطي رحلة مشروعك كاملة
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              كل حل له صفحة مستقلة توضح ما يشمله والنتائج المتوقعة منه.
            </p>
          </div>
        </section>

        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="mb-6 text-2xl font-semibold text-navy sm:text-3xl">قائمة الحلول</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s, i) => (
                <SolutionCard key={s.id} s={s} index={i} />
              ))}
            </div>
          </div>
        </section>

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
