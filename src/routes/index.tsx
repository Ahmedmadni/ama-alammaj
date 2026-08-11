import { createFileRoute, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Hero } from "@/components/masar/hero";
import { ChallengesTicker } from "@/components/masar/challenges-ticker";
import { Solutions } from "@/components/masar/sections";
import { StatsBar, CTASection, Footer } from "@/components/masar/closing";
import { Reveal } from "@/components/masar/section";
import { solutions } from "@/data/site";


const title = "AMA | شركة العماج محمد عبدالرحمن للخدمات المتكاملة";
const description =
  "شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) تجمع التنظيم والتقنية والتصميم والتسويق ودعم التشغيل لمساعدة مشروعك على الانطلاق والنمو في مكان واحد.";

export const Route = createFileRoute("/")({

  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      {
        name: "keywords",
        content:
          "حلول أعمال، تصميم مواقع، متاجر إلكترونية، تسويق رقمي، أنظمة إدارية، شركات ناشئة، السعودية",
      },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { property: "og:locale", content: "ar_SA" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfessionalService",
          name: "AMA",
          description,
          areaServed: "SA",
          url: "/",
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "حلول AMA",
            itemListElement: solutions.map((s) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: s.title, description: s.desc },
            })),
          },
        }),
      },
    ],
  }),
  component: Index,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-center text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">الصفحة غير موجودة</div>
  ),
});

const explore = [
  {
    to: "/portfolio" as const,
    eyebrow: "أعمالنا",
    title: "مواقع ومتاجر ومنصات نفّذناها",
    desc: "استعرض المشاريع الرقمية وقصص العملاء.",
  },
  {
    to: "/why-us" as const,
    eyebrow: "لماذا AMA",
    title: "منظومة واحدة بدل تعدد المزودين",
    desc: "منهجية عملنا، مراحل النمو، وآراء العملاء.",
  },
  {
    to: "/systems" as const,
    eyebrow: "البرامج والأنظمة",
    title: "اختر الأدوات قبل أن تستثمر فيها",
    desc: "ترشيح الأنظمة وتهيئتها وتدريب الفريق.",
  },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <Hero />
        <ChallengesTicker />
        <Solutions />

        <section className="pb-4 pt-6 lg:pb-8">
          <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:px-6 md:grid-cols-3">
            {explore.map((e, i) => (
              <Reveal key={e.to} delay={i * 0.05} className="h-full">
                <Link
                  to={e.to}
                  className="group flex h-full flex-col rounded-3xl border border-hairline bg-mist p-7 transition-colors hover:border-primary"
                >
                  <span className="text-xs font-semibold text-primary">{e.eyebrow}</span>
                  <h2 className="mt-3 text-lg font-bold leading-snug text-navy">{e.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {e.desc}
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                    تصفّح
                    <span className="transition-transform group-hover:-translate-x-1" aria-hidden>
                      ←
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <StatsBar />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}

