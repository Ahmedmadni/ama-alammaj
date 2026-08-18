import { useEffect } from "react";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { ServiceRequestForm } from "@/components/masar/service-request";
import { supabase } from "@/integrations/supabase/client";
import { rememberReferralCode } from "@/lib/lead-draft";
import { SITE_URL, trustStrip } from "@/data/site";

/**
 * صفحة رابط الإحالة العامة — /ref/:code
 *
 * عامة بالكامل ولا تتطلب تسجيل دخول الزائر. الكود في الرابط لا يكشف هوية
 * صاحبه: التحقق يتم عبر دالة تُعيد صحة الكود فقط، وربط العميل بصاحب الرابط
 * يتم داخل قاعدة البيانات لا في المتصفح.
 *
 * لا تُفهرَس هذه الصفحة: هي نقطة دخول تسويقية لا محتوى فريدًا، وفهرستها
 * تُنشئ نسخًا متعددة من نموذج الطلب نفسه.
 */
export const Route = createFileRoute("/ref/$code")({
  ssr: false,
  loader: async ({ params }) => {
    const { data, error } = await supabase.rpc("referral_code_is_active", {
      _code: params.code,
    });
    if (error || data !== true) throw notFound();
    return { code: params.code.trim().toUpperCase() };
  },
  head: () => ({
    meta: [
      { title: "اطلب خدمتك | AMA BUSINESS SOLUTIONS" },
      {
        name: "description",
        content:
          "اترك بياناتك ليتواصل معك فريق AMA BUSINESS SOLUTIONS ويقترح الحل المناسب لمرحلة مشروعك.",
      },
      { name: "robots", content: "noindex, follow" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/request` }],
  }),
  component: ReferralLandingPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center gap-4 px-4 text-center text-navy">
      <div>
        <p className="text-xl font-bold">رابط الإحالة غير صالح</p>
        <p className="mt-2 text-sm text-muted-foreground">قد يكون الرابط منتهيًا أو غير مفعّل.</p>
        <Link to="/request" className="mt-4 inline-block text-sm font-semibold text-primary">
          اطلب الخدمة مباشرة
        </Link>
      </div>
    </div>
  ),
});

function ReferralLandingPage() {
  const { code } = Route.useLoaderData();

  // يُحفظ الكود للجلسة كلها، فلو تصفّح الزائر الموقع قبل أن يملأ النموذج
  // تبقى الإحالة منسوبة لصاحبها.
  useEffect(() => {
    rememberReferralCode(code);
  }, [code]);

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              دعوة خاصة
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-semibold leading-tight text-navy sm:text-4xl lg:text-[2.5rem]">
              كل ما يحتاجه مشروعك للانطلاق والنمو… في مكان واحد
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              وصلت إلينا عبر دعوة من أحد شركائنا. شاركنا وضع مشروعك الحالي، وسيتواصل معك فريق AMA
              BUSINESS SOLUTIONS لاقتراح الخطوة المناسبة.
            </p>
            <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {trustStrip.map((t) => (
                <div
                  key={t.title}
                  className="rounded-2xl border border-hairline bg-background/70 p-4"
                >
                  <dt className="text-sm font-bold text-navy">{t.title}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{t.desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* نفس نموذج الطلب المعتمد في الموقع — لا نموذج موازٍ ولا حقول مُختلقة */}
        <ServiceRequestForm source="referral" />
      </main>
      <Footer />
    </div>
  );
}
