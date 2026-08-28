import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { ServiceRequestForm } from "@/components/masar/service-request";
import { SITE_URL } from "@/data/site";
import { useLanguage } from "@/lib/i18n";

const title = "طلب خدمة ومقياس الجاهزية | AMA BUSINESS SOLUTIONS";
const description =
  "أجب عن أسئلة مقياس جاهزية مشروعك ثم أرسل طلب الخدمة، وسيعود إليك فريق AMA BUSINESS SOLUTIONS بخطوة عملية واضحة.";

/**
 * سياق الرحلة الذكية أو صفحة خدمة يصل عبر رابط الصفحة فلا يعيد العميل
 * اختيار الخدمة. pillar/group/sub_service هي العقد الحالية (التصنيف
 * المعتمد)؛ service يبقى مدعومًا مؤقتًا كتوافق مع روابط قديمة (كانت تحمل
 * عنوان خدمة فرعية سابقة) — يُحوَّل داخل ServiceRequestForm، لا هنا.
 */
type RequestSearch = {
  pillar?: string | undefined;
  group?: string | undefined;
  sub_service?: string | undefined;
  service?: string | undefined;
  situation?: string | undefined;
  source?: string | undefined;
};

export const Route = createFileRoute("/request")({
  validateSearch: (search: Record<string, unknown>): RequestSearch => ({
    pillar: typeof search["pillar"] === "string" ? search["pillar"] : undefined,
    group: typeof search["group"] === "string" ? search["group"] : undefined,
    sub_service: typeof search["sub_service"] === "string" ? search["sub_service"] : undefined,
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
  const { pillar, group, sub_service, service, situation, source } = Route.useSearch();
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-10 pt-32 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              {isEn ? "Request service" : "طلب خدمة"}
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight text-navy sm:text-4xl lg:text-[2.5rem]">
              {isEn
                ? "Request your service and check your project's readiness"
                : "اطلب خدمتك وقِس جاهزية مشروعك"}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              {isEn
                ? "Answer the readiness check questions, then send your request — we'll get back to you with a clear next step."
                : "أجب عن أسئلة مقياس الجاهزية ثم أرسل طلبك، ونعود إليك بخطوة عملية واضحة."}
            </p>
          </div>
        </section>
        <ServiceRequestForm
          presetPillar={pillar}
          presetGroup={group}
          presetSubService={sub_service}
          legacyPresetService={service}
          situation={situation}
          source={source}
        />
      </main>
      <Footer />
    </div>
  );
}
