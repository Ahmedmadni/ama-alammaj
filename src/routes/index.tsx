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
import {
  StatsBar,
  PartnerMarquee,
  CaseStudies,
  Assessment,
  CTASection,
  Footer,
} from "@/components/masar/closing";

const title = "مسار | حلول أعمال ونمو متكاملة للشركات الناشئة والمنشآت";
const description =
  "مسار منصة سعودية تجمع التنظيم والتقنية والتصميم والتسويق ودعم التشغيل لمساعدة مشروعك على الانطلاق والنمو في مكان واحد.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <Hero />
        <TrustStrip />
        <PortfolioShowcase />
        <ChallengesTicker />
        <Solutions />
        <GrowthJourney />
        <WhyUsGrid />
        <ProcessTimeline />
        <ProjectStages />
        <SystemsCarousel />
        <StatsBar />
        <CaseStudies />
        <PartnerMarquee />
        <Assessment />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
