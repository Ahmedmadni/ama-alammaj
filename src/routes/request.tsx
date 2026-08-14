import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { ServiceRequestForm } from "@/components/masar/service-request";
import { SITE_URL } from "@/data/site";


const title = "طلب خدمة ومقياس الجاهزية | شركة العماج AMA";
const description =
  "أجب عن أسئلة مقياس جاهزية مشروعك ثم أرسل طلب الخدمة، وسيعود إليك فريق شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) بخطوة عملية واضحة.";

/** سياق الرحلة الذكية يصل عبر رابط الصفحة فلا يعيد العميل اختيار الخدمة. */
type RequestSearch = {
  service?: string | undefined;
  situation?: string | undefined;
  source?: string | undefined;
};

export const Route = createFileRoute("/request")({
  validateSearch: (search: Record<string, unknown>): RequestSearch => ({
    service: typeof search["service"] === "string" ? search["service"] : undefined,
    situation: typeof search["situation"] === "string" ? search["situation"] : undefined,
    source: typeof search["source"] === "string" ? search["source"] : undefined,
  }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE_URL}/request` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/request` }],
  }),
  component: RequestPage,
});

function RequestPage() {
  const { service, situation, source } = Route.useSearch();
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-10 pt-32 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              طلب خدمة
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight text-navy sm:text-4xl lg:text-5xl">
              اطلب خدمتك وقِس جاهزية مشروعك
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              أجب عن أسئلة مقياس الجاهزية ثم أرسل طلبك، ونعود إليك بخطوة عملية واضحة.
            </p>
          </div>
        </section>
        <ServiceRequestForm presetService={service} situation={situation} source={source} />
      </main>
      <Footer />
    </div>
  );
}
