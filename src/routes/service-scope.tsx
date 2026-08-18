import { createFileRoute, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { SITE_URL } from "@/data/site";

const title = "نطاق الخدمات | AMA BUSINESS SOLUTIONS";
const description =
  "نطاق الخدمات المتكاملة التي تقدّمها شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA): الاستشارات الإدارية، الحلول الرقمية، التسويق، ودعم الأعمال والتشغيل.";
const canonical = `${SITE_URL}/service-scope`;

export const Route = createFileRoute("/service-scope")({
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
  component: ServiceScopePage,
});

const scope = [
  {
    no: "01",
    title: "الاستشارات الإدارية ودعم الأعمال",
    body: "مساعدة المنشآت على ترتيب أولوياتها وتنظيم عملياتها اليومية وتوثيق مسارات العمل، بما يقلّل التشتت ويرفع كفاءة الفريق دون الحاجة لتعدد مزوّدي الخدمة.",
  },
  {
    no: "02",
    title: "الحلول الرقمية",
    body: "تصميم وتطوير المواقع والمتاجر الإلكترونية والمنصات، مع ترشيح الأنظمة والبرامج المناسبة لحجم المنشأة وتهيئتها وتدريب الفريق عليها.",
  },
  {
    no: "03",
    title: "التسويق والنمو",
    body: "بناء خطط تسويقية مبنية على أهداف وقنوات واضحة، مع متابعة الأداء وتحسينه بشكل دوري.",
  },
  {
    no: "04",
    title: "الكفاءات والفرق",
    body: "تحديد الاحتياج من الكفاءات وربطه بمتطلبات مرحلة المشروع، والمساعدة في استقطابها أو الاستعانة بها بالنمط المناسب.",
  },
];

function ServiceScopePage() {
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
              نطاق الخدمات
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              تقدّم شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA) حلول أعمال متكاملة تجمع بين
              الاستشارة والتنفيذ ضمن أربعة مجالات رئيسية.
            </p>
            <p className="mt-3 text-sm text-muted-foreground/70">
              الخدمات ذات الطابع الإداري والمالي تُقدَّم كدعم تنظيمي وتشغيلي، ولا تُمثّل ممارسة
              محاسبية أو مراجعة حسابات مرخّصة؛ وتُنفَّذ الأعمال المهنية التي تتطلب ترخيصًا خاصًا من
              خلال جهات ومختصين مرخّصين وفق الأنظمة المعمول بها.
            </p>
          </div>
        </section>

        <section className="py-16 lg:py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="flex flex-col">
              {scope.map((s) => (
                <div
                  key={s.no}
                  className="border-b border-hairline py-8 first:pt-0 last:border-b-0"
                >
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-sm text-primary" aria-hidden>
                      {s.no}
                    </span>
                    <h2 className="font-display text-xl font-bold text-navy sm:text-2xl">
                      {s.title}
                    </h2>
                  </div>
                  <p className="mt-4 text-base leading-relaxed text-navy/80">{s.body}</p>
                </div>
              ))}
            </div>
            <Link
              to="/solutions"
              className="mt-10 inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
              استعرض تفاصيل كل حل
              <span aria-hidden>←</span>
            </Link>
          </div>
        </section>

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
