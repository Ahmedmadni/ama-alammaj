import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection, StatsBar } from "@/components/masar/closing";
import { WhyUsGrid, ProcessTimeline, GrowthJourney } from "@/components/masar/sections";
import { Testimonials } from "@/components/masar/testimonials";
import { listPublicTestimonials } from "@/lib/testimonials.functions";
import { SITE_URL } from "@/data/site";

const title = "لماذا شركة العماج AMA | منظومة واحدة لنمو مشروعك";
const description =
  "تعرّف على ما يميز شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA): فريق متعدد التخصصات، حلول مرنة حسب مرحلة المشروع، ومنهجية عمل واضحة من الاحتياج إلى التنفيذ.";
const canonical = `${SITE_URL}/why-us`;

export const Route = createFileRoute("/why-us")({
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
  }),
  loader: async () => ({ testimonials: await listPublicTestimonials() }),
  component: WhyUsPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">الصفحة غير موجودة</div>
  ),
});

function WhyUsPage() {
  const { testimonials } = Route.useLoaderData();
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              لماذا شركة العماج AMA
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight text-navy sm:text-4xl lg:text-5xl">
              جهة واحدة ترافقك من الفكرة إلى التوسع
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              بدل تعدد المزودين وتشتت الجهود، نجمع التنظيم والتقنية والتسويق في منظومة مترابطة.
            </p>
          </div>
        </section>

        <WhyUsGrid />
        <ProcessTimeline />
        <GrowthJourney />
        <StatsBar />
        <Testimonials items={testimonials} />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
