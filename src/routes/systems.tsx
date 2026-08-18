import { createFileRoute, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { SystemsCarousel, ProjectStages } from "@/components/masar/sections";
import { SITE_URL, systems } from "@/data/site";

const title = "البرامج والأنظمة | AMA BUSINESS SOLUTIONS — اختر الأدوات قبل أن تستثمر";
const description =
  "نرشّح لك أنظمة المحاسبة والموارد البشرية وإدارة العملاء والمشاريع والتجارة الإلكترونية المناسبة لحجم مشروعك، ونهيّئها وندرّب فريقك عليها.";
const canonical = `${SITE_URL}/systems`;

export const Route = createFileRoute("/systems")({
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
          "@type": "CollectionPage",
          name: title,
          description,
          url: canonical,
          inLanguage: "ar",
          mainEntity: {
            "@type": "ItemList",
            name: "أنواع الأنظمة التي نرشّحها ونهيّئها",
            itemListElement: systems.map((sys, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: sys.title,
              description: sys.desc,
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
            { "@type": "ListItem", position: 2, name: "البرامج والأنظمة", item: canonical },
          ],
        }),
      },
    ],
  }),
  component: SystemsPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">الصفحة غير موجودة</div>
  ),
});

function SystemsPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              البرامج والأنظمة
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight text-navy sm:text-4xl lg:text-[2.5rem]">
              اختر الأدوات المناسبة قبل أن تستثمر فيها
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              نساعدك على تحديد الاحتياج، ومقارنة الخيارات، وتهيئة النظام وتدريب فريقك عليه.
            </p>
            <Link
              to="/solutions/$slug"
              params={{ slug: "systems" }}
              className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-soft"
            >
              تفاصيل حل البرامج والأنظمة
            </Link>
          </div>
        </section>

        <SystemsCarousel />
        <ProjectStages />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
