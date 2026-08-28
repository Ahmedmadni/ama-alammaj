import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { PillarCard } from "@/components/masar/pillar-card";
import { listServiceTaxonomy } from "@/lib/service-taxonomy.functions";
import { SITE_URL } from "@/data/site";
import { useLanguage } from "@/lib/i18n";
import type { ServicePillarTaxonomy } from "@/data/service-taxonomy";

const title = "الحلول | AMA BUSINESS SOLUTIONS — حلول أعمال ونمو متكاملة";
const description =
  "خدمات AMA BUSINESS SOLUTIONS الرئيسية: الدعم الإداري والتشغيلي، التسويق وأبحاث السوق، والذكاء الاصطناعي والحلول الرقمية.";
const canonical = `${SITE_URL}/solutions`;

export const Route = createFileRoute("/solutions/")({
  loader: () => listServiceTaxonomy(),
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
            itemListElement: ((loaderData ?? []) as readonly ServicePillarTaxonomy[]).map(
              (p, i) => ({
                "@type": "ListItem",
                position: i + 1,
                item: {
                  "@type": "Service",
                  name: p.titleAr,
                  description: p.descriptionAr,
                  url: `${SITE_URL}/solutions/${p.slug}`,
                },
              }),
            ),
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
  const pillars = Route.useLoaderData() as readonly ServicePillarTaxonomy[];
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              {isEn ? "Solutions" : "الحلول"}
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight text-navy sm:text-4xl lg:text-[2.5rem]">
              {isEn
                ? "Connected solutions covering your project's full journey"
                : "حلول مترابطة تغطي رحلة مشروعك كاملة"}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              {isEn
                ? "Each sector has its own page detailing its service groups and the actual sub-services you can request."
                : "لكل قطاع صفحة مستقلة توضح مجموعات خدماته والخدمات الفرعية الفعلية التي يمكنك طلبها."}
            </p>
          </div>
        </section>

        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pillars.map((p, i) => (
                <PillarCard key={p.slug} pillar={p} index={i} />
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
