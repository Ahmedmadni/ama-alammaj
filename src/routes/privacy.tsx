import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { SITE_URL } from "@/data/site";

const title = "سياسة الخصوصية | AMA BUSINESS SOLUTIONS";
const description =
  "سياسة الخصوصية الخاصة بشركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) وكيفية جمع بياناتك واستخدامها وحمايتها.";
const canonical = `${SITE_URL}/privacy`;

export const Route = createFileRoute("/privacy")({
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
  component: PrivacyPage,
});

const sections = [
  {
    title: "١. البيانات التي نجمعها",
    body: "نجمع البيانات التي تزوّدنا بها مباشرة عند تعبئة نموذج طلب الخدمة أو التواصل معنا، مثل الاسم ورقم الجوال والبريد الإلكتروني واسم المنشأة وتفاصيل الطلب. قد نجمع أيضًا بيانات تقنية أساسية عن استخدام الموقع لأغراض تحسين الأداء.",
  },
  {
    title: "٢. كيف نستخدم بياناتك",
    body: "تُستخدم البيانات للتواصل معك بشأن طلبك، وتقديم عرض أو استشارة مناسبة، وتحسين خدماتنا. لا تُستخدم بياناتك لأي غرض آخر دون إشعارك.",
  },
  {
    title: "٣. مشاركة البيانات",
    body: "لا نبيع بياناتك ولا نشاركها مع أطراف خارجية إلا في الحدود اللازمة لتقديم الخدمة (مثل مزوّدي الاستضافة والبنية التقنية)، أو عند وجود التزام نظامي يقتضي ذلك.",
  },
  {
    title: "٤. حماية البيانات",
    body: "نتّخذ إجراءات تقنية وتنظيمية معقولة لحماية بياناتك من الوصول غير المصرّح به، بما في ذلك التحكم في الصلاحيات داخل فريق العمل.",
  },
  {
    title: "٥. حقوقك",
    body: "يمكنك في أي وقت طلب الاطلاع على بياناتك المخزّنة لدينا أو تصحيحها أو طلب حذفها، من خلال التواصل معنا عبر بيانات الاتصال المتاحة في الموقع.",
  },
  {
    title: "٦. التحديثات على هذه السياسة",
    body: "قد تُحدَّث هذه السياسة من وقت لآخر لتعكس تطور خدماتنا أو المتطلبات النظامية. ستُنشر أي تحديثات على هذه الصفحة.",
  },
];

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
              قانوني
            </span>
            <h1 className="font-display mt-4 text-3xl font-semibold leading-tight text-navy sm:text-[2.5rem]">
              سياسة الخصوصية
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              توضّح هذه السياسة كيف تجمع شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) بياناتك
              وتستخدمها وتحميها عند تعاملك مع موقعنا وخدماتنا.
            </p>
            <p className="mt-3 text-sm text-muted-foreground/70">
              هذا محتوى عام قابل للمراجعة القانونية، وليس استشارة نظامية.
            </p>
          </div>
        </section>

        <section className="py-16 lg:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="flex flex-col">
              {sections.map((s) => (
                <div
                  key={s.title}
                  className="border-b border-hairline py-8 first:pt-0 last:border-b-0"
                >
                  <h2 className="font-display text-xl font-bold text-navy sm:text-2xl">
                    {s.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-navy/80">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
