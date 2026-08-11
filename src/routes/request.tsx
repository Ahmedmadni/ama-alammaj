import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { ServiceRequestForm } from "@/components/masar/service-request";

const title = "طلب خدمة ومقياس الجاهزية | AMA";
const description =
  "أجب عن أسئلة مقياس جاهزية مشروعك ثم أرسل طلب الخدمة، وسيعود إليك فريق شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) بخطوة عملية واضحة.";

export const Route = createFileRoute("/request")({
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
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <ServiceRequestForm />
      </main>
      <Footer />
    </div>
  );
}
