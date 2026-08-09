import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Hero, TrustStrip } from "@/components/masar/hero";
import { PortfolioShowcase } from "@/components/masar/portfolio";
import { ChallengesTicker } from "@/components/masar/challenges-ticker";
import {
  Solutions,
  GrowthJourney,
  WhyUsGrid,
  ProcessTimeline,
  ProjectStages,
  SystemsCarousel,
} from "@/components/masar/sections";
import { StatsBar, PartnerMarquee, CTASection, Footer } from "@/components/masar/closing";
import { Testimonials } from "@/components/masar/testimonials";
import { ServiceRequestForm } from "@/components/masar/service-request";
import { listPublicProjects } from "@/lib/projects.functions";
import { solutions } from "@/data/site";

const title = "مسار | حلول أعمال ونمو متكاملة للشركات الناشئة والمنشآت";
const description =
  "مسار منصة سعودية تجمع التنظيم والتقنية والتصميم والتسويق ودعم التشغيل لمساعدة مشروعك على الانطلاق والنمو في مكان واحد.";

export const Route = createFileRoute("/")({
  loader: () => listPublicProjects(),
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
          name: "مسار",
          description,
          areaServed: "SA",
          url: "/",
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "حلول مسار",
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

function Index() {
  const projects = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <Hero />
        <TrustStrip />
        <PortfolioShowcase projects={projects} />
        <ChallengesTicker />
        <Solutions />
        <GrowthJourney />
        <WhyUsGrid />
        <ProcessTimeline />
        <ProjectStages />
        <SystemsCarousel />
        <StatsBar />
        <PartnerMarquee />
        <Testimonials />
        <ServiceRequestForm />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
