import { createFileRoute, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Hero, TrustStrip } from "@/components/masar/hero";
import { ChallengesTicker } from "@/components/masar/challenges-ticker";
import { HomeServices, IntegratedApproach, WhyUsGrid } from "@/components/masar/sections";
import { StatsBar, CTASection, Footer } from "@/components/masar/closing";
import { Testimonials } from "@/components/masar/testimonials";
import { SmartJourney } from "@/components/masar/smart-journey";
import { ProjectCard } from "@/components/masar/portfolio";
import { SectionHeader, Reveal } from "@/components/masar/section";
import { SectionDivider } from "@/components/ui/vectors";
import { whyUs, SITE_URL } from "@/data/site";
import { sortProjects, type Project } from "@/data/projects";
import { listPublicProjects } from "@/lib/projects.functions";
import { listServiceTaxonomy } from "@/lib/service-taxonomy.functions";
import { SERVICE_TAXONOMY, type ServicePillarTaxonomy } from "@/data/service-taxonomy";
import { listPublicTestimonials } from "@/lib/testimonials.functions";
import type { Testimonial } from "@/data/testimonials";
import { motionStagger } from "@/lib/motion-tokens";
import { MotionDebug } from "@/components/motion/motion-debug";
import { useLanguage } from "@/lib/i18n";

const title = "AMA BUSINESS SOLUTIONS | الخدمات المتكاملة لانطلاق مشروعك ونموه";
const description =
  "AMA BUSINESS SOLUTIONS تجمع التنظيم والتقنية والتصميم والتسويق ودعم التشغيل لمساعدة مشروعك على الانطلاق والنمو في مكان واحد.";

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
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:locale", content: "ar_SA" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfessionalService",
          name: "AMA BUSINESS SOLUTIONS",
          description,
          areaServed: "SA",
          url: SITE_URL,
          logo: `${SITE_URL}/brand/ama-lockup-on-light.png`,
          image: `${SITE_URL}/brand/ama-lockup-on-light.png`,
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "حلول AMA BUSINESS SOLUTIONS",
            itemListElement: SERVICE_TAXONOMY.flatMap((p) =>
              p.groups.flatMap((g) =>
                g.subServices.map((s) => ({
                  "@type": "Offer",
                  itemOffered: {
                    "@type": "Service",
                    name: s.titleAr,
                    description: s.shortDescAr,
                    serviceType: p.titleAr,
                  },
                })),
              ),
            ),
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "AMA BUSINESS SOLUTIONS",
          url: SITE_URL,
          inLanguage: "ar",
        }),
      },
    ],
  }),
  loader: async () => {
    const [projects, pillars, testimonials] = await Promise.all([
      listPublicProjects(),
      listServiceTaxonomy(),
      listPublicTestimonials(),
    ]);
    return { projects, pillars, testimonials };
  },
  component: Index,
  errorComponent: IndexErrorComponent,
  notFoundComponent: IndexNotFoundComponent,
});

const homeWhyUs = whyUs.slice(0, 5);

function IndexErrorComponent() {
  const { language } = useLanguage();
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center text-navy">
      {language === "en"
        ? "Couldn't load the page, try refreshing."
        : "تعذّر تحميل الصفحة، حاول التحديث."}
    </div>
  );
}

function IndexNotFoundComponent() {
  const { language } = useLanguage();
  return (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      {language === "en" ? "Page not found" : "الصفحة غير موجودة"}
    </div>
  );
}

function Index() {
  const { projects, pillars, testimonials } = Route.useLoaderData() as {
    projects: Project[];
    pillars: readonly ServicePillarTaxonomy[];
    testimonials: Testimonial[];
  };
  const proof = sortProjects(projects.filter((p) => p.featured)).slice(0, 3);
  const selected = proof.length ? proof : sortProjects(projects).slice(0, 3);
  const { language } = useLanguage();
  const isEn = language === "en";

  return (
    <div className="min-h-screen bg-background">
      <MotionDebug />
      <Navigation />
      <main>
        <Hero />
        <ChallengesTicker />
        <TrustStrip />
        {/*
         * الترتيب الأصلي للرئيسية محفوظ كاملًا. الأقسام الأربعة المختارة
         * (خدماتنا، نهجنا، لماذا نحن، الدعوة للتواصل) تبقى كل واحدة في
         * موضعها الطبيعي، وتتحوّل داخليًا إلى بطاقة لاصقة مستقلة عبر
         * compact — لا حاجة لتجاورها فالتراكم الآن لكل قسم مع ما يليه
         * مباشرةً أيًّا كان (راجع src/components/masar/stacked-sections.tsx).
         */}
        <HomeServices pillars={pillars} compact />
        <SmartJourney pillars={pillars} />
        <IntegratedApproach compact />
        <SectionDivider />
        <WhyUsGrid items={homeWhyUs} compact />
        <Testimonials items={testimonials} />

        {selected.length > 0 && (
          <section className="py-20 lg:py-28">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHeader
                eyebrow={isEn ? "Our work" : "أعمالنا"}
                title={isEn ? "Examples of projects we've delivered" : "نماذج من مشاريع نفّذناها"}
                align="start"
                action={
                  <Link
                    to="/portfolio"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
                  >
                    {isEn ? "See success stories" : "استعرض قصص النجاح"}
                    <span aria-hidden>←</span>
                  </Link>
                }
              />
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {selected.map((p, i) => (
                  <Reveal key={p.id} delay={i * motionStagger.default}>
                    <ProjectCard project={p} size="sm" scrollPreview />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        <StatsBar />
        <CTASection stickyCard />
      </main>
      <Footer />
    </div>
  );
}
