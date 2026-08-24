import { createFileRoute, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Hero } from "@/components/masar/hero";
import { ChallengesTicker } from "@/components/masar/challenges-ticker";
import { HomeServices, IntegratedApproach, WhyUsGrid } from "@/components/masar/sections";
import { StatsBar, CTASection, Footer } from "@/components/masar/closing";
import { Testimonials } from "@/components/masar/testimonials";
import { SmartJourney } from "@/components/masar/smart-journey";
import { ProjectCard } from "@/components/masar/portfolio";
import { SectionHeader, Reveal } from "@/components/masar/section";
import { StackedSectionGroup, StackedSection } from "@/components/masar/stacked-sections";
import { solutions, whyUs, SITE_URL } from "@/data/site";
import { sortProjects, type Project } from "@/data/projects";
import { listPublicProjects } from "@/lib/projects.functions";
import { listPublicServices } from "@/lib/services.functions";
import { listPublicTestimonials } from "@/lib/testimonials.functions";
import type { Service } from "@/data/services";
import type { Testimonial } from "@/data/testimonials";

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
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "حلول AMA BUSINESS SOLUTIONS",
            itemListElement: solutions.map((s) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: s.title, description: s.desc },
            })),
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
    const [projects, services, testimonials] = await Promise.all([
      listPublicProjects(),
      listPublicServices(),
      listPublicTestimonials(),
    ]);
    return { projects, services, testimonials };
  },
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

const homeWhyUs = whyUs.slice(0, 5);

function Index() {
  const { projects, services, testimonials } = Route.useLoaderData() as {
    projects: Project[];
    services: Service[];
    testimonials: Testimonial[];
  };
  const proof = sortProjects(projects.filter((p) => p.featured)).slice(0, 3);
  const selected = proof.length ? proof : sortProjects(projects).slice(0, 3);
  const homeServices = services.filter((s) => s.showHomepage).slice(0, 4);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <Hero />
        <ChallengesTicker />

        {/*
         * مكدّس بطاقات الرئيسية: أربعة أقسام كاملة تتراكم فوق بعضها أثناء
         * التمرير (خدماتنا ← نهجنا ← لماذا نحن ← الدعوة للتواصل). التراكم
         * يتطلّب أن تكون البطاقات أشقّاء مباشرين، لذا انتقلت الأقسام التي
         * كانت تتخلّلها (اختر احتياجك، آراء العملاء، الأعمال، المؤشرات) إلى
         * ما بعد المكدّس مع الحفاظ على ترتيب الأربعة نفسه.
         */}
        <StackedSectionGroup className="py-8 lg:py-14">
          <StackedSection index={0}>
            <HomeServices services={homeServices} compact />
          </StackedSection>
          <StackedSection index={1}>
            <IntegratedApproach compact />
          </StackedSection>
          <StackedSection index={2}>
            <WhyUsGrid items={homeWhyUs} compact />
          </StackedSection>
          <StackedSection index={3}>
            <CTASection compact />
          </StackedSection>
        </StackedSectionGroup>

        <SmartJourney services={services} />
        <Testimonials items={testimonials} />

        {selected.length > 0 && (
          <section className="py-20 lg:py-28">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <SectionHeader
                eyebrow="أعمالنا"
                title="نماذج من مشاريع نفّذناها"
                align="start"
                action={
                  <Link
                    to="/portfolio"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
                  >
                    استعرض قصص النجاح
                    <span aria-hidden>←</span>
                  </Link>
                }
              />
              <div className="mt-10 grid gap-6 md:grid-cols-3">
                {selected.map((p, i) => (
                  <Reveal key={p.id} delay={i * 0.05}>
                    <ProjectCard project={p} size="sm" />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        <StatsBar />
      </main>
      <Footer />
    </div>
  );
}
