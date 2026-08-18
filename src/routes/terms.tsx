import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { SITE_URL } from "@/data/site";

const title = "الشروط والأحكام | AMA BUSINESS SOLUTIONS";
const description =
  "الشروط والأحكام الخاصة باستخدام موقع وخدمات شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";
const canonical = `${SITE_URL}/terms`;

export const Route = createFileRoute("/terms")({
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
  component: TermsPage,
});

const sections = [
  {
    title: "١. قبول الشروط",
    body: "يُعدّ استخدامك لموقع AMA BUSINESS SOLUTIONS أو تقديم طلب خدمة من خلاله موافقة منك على هذه الشروط. إذا كنت لا توافق على أي جزء منها، يُرجى عدم استخدام الموقع.",
  },
  {
    title: "٢. طبيعة الخدمات",
    body: "تقدّم AMA BUSINESS SOLUTIONS حلول أعمال متكاملة تشمل الاستشارات الإدارية والحلول الرقمية ودعم التنظيم والتشغيل والتسويق. تُحدَّد نطاق كل خدمة وشروط تنفيذها بشكل منفصل عند الاتفاق مع العميل، ولا تُلزم هذه الصفحة وحدها بتفاصيل تنفيذية محددة.",
  },
  {
    title: "٣. طلبات الخدمة",
    body: "تعبئة نموذج طلب الخدمة لا تُنشئ التزامًا تعاقديًا تلقائيًا؛ إذ يتواصل فريقنا معك لمناقشة الاحتياج والنطاق والتكلفة قبل أي اتفاق نهائي.",
  },
  {
    title: "٤. حدود المسؤولية",
    body: "نبذل جهدًا معقولًا لضمان دقة المحتوى المعروض على الموقع، دون تقديم أي ضمانات صريحة أو ضمنية تتجاوز ما يُتفق عليه كتابيًا في نطاق كل مشروع.",
  },
  {
    title: "٥. الملكية الفكرية",
    body: "جميع المحتويات المعروضة على هذا الموقع، بما في ذلك الشعار والنصوص والتصاميم، مملوكة لشركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) ما لم يُذكر خلاف ذلك.",
  },
  {
    title: "٦. القانون الواجب التطبيق",
    body: "تخضع هذه الشروط وتُفسَّر وفقًا للأنظمة المعمول بها في المملكة العربية السعودية.",
  },
  {
    title: "٧. التعديلات",
    body: "قد تُحدَّث هذه الشروط دوريًا لتعكس تطور خدماتنا. يُنصح بمراجعة هذه الصفحة بشكل دوري.",
  },
];

function TermsPage() {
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
              الشروط والأحكام
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              تنظّم هذه الشروط استخدامك لموقع شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA)
              وتعاملك مع طلبات الخدمة المقدَّمة من خلاله.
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
