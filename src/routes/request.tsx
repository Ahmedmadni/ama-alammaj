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
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
    links: [{ rel: "canonical", href: "/request" }],
  }),
  component: RequestPage,
});

function RequestPage() {
  const { service, situation, source } = Route.useSearch();
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <ServiceRequestForm presetService={service} situation={situation} source={source} />
      </main>
      <Footer />
    </div>
  );
}
