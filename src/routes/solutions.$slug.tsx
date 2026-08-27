import { useState } from "react";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { Reveal } from "@/components/masar/section";
import { SmartLeadForm } from "@/components/masar/smart-lead-form";
import { RelatedArticles } from "@/components/masar/related-articles";
import { LEAD_SOURCES } from "@/data/journey";
import { listPublicServices } from "@/lib/services.functions";
import { listPublicArticlesPage } from "@/lib/articles.functions";
import { categoryForService, labelsForService } from "@/data/article-categories";
import { SITE_URL } from "@/data/site";

export const Route = createFileRoute("/solutions/$slug")({
  loader: async ({ params }) => {
    const services = await listPublicServices();
    const service = services.find((s) => s.id === params.slug);
    if (!service) throw notFound();
    const others = services.filter((x) => x.id !== service.id).slice(0, 3);

    // مقالات ذات صلة بهذه الخدمة تحديدًا، عبر كل تصنيفات المقالات المرتبطة
    // بها في المصدر الموحّد (article-categories.ts) — قد يقود أكثر من تصنيف
    // تحريري لنفس الخدمة الرئيسية (علاقة N:1)، فتُجمع كل صياغاتها معًا عند
    // الاستعلام. category يبقى تصنيفًا واحدًا تمثيليًا لعنوان القسم ورابط
    // الأرشيف. أحدث 3 مقالات منشورة فقط.
    const category = categoryForService(service.id);
    const relatedLabels = labelsForService(service.id);
    const relatedArticles = relatedLabels.length
      ? (
          await listPublicArticlesPage({
            data: { page: 1, pageSize: 3, categories: relatedLabels },
          })
        ).items
      : [];

    return { service, others, category, relatedArticles };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "الحل غير موجود | AMA BUSINESS SOLUTIONS" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const title = `${loaderData.service.title} | AMA BUSINESS SOLUTIONS`;
    // وصف الميتا من intro المطوَّل: قصّ عند حد كلمة كاملة بدل تقطيع منتصف
    // كلمة، وإلا فالنص الكامل إن كان أقصر أصلًا من الحد.
    const description =
      loaderData.service.intro.length <= 155
        ? loaderData.service.intro
        : `${loaderData.service.intro.slice(0, 155).replace(/\s+\S*$/, "")}…`;
    const canonical = `${SITE_URL}/solutions/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: canonical },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Service",
            name: loaderData.service.title,
            description: loaderData.service.intro,
            serviceType: loaderData.service.category,
            url: canonical,
            areaServed: "SA",
            provider: {
              "@type": "ProfessionalService",
              name: "AMA BUSINESS SOLUTIONS",
              url: SITE_URL,
            },
            // عناصر "ماذا نقدّم ضمن هذا الحل" كخدمات فرعية مُهيكلة — نفس
            // المحتوى المعروض على الصفحة، بلا أي إضافة غير ظاهرة للزائر.
            ...(loaderData.service.includes.length > 0
              ? {
                  hasOfferCatalog: {
                    "@type": "OfferCatalog",
                    name: `ما يشمله ${loaderData.service.title}`,
                    itemListElement: loaderData.service.includes.map((item, i) => ({
                      "@type": "Offer",
                      position: i + 1,
                      itemOffered: { "@type": "Service", name: item },
                    })),
                  },
                }
              : {}),
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "الحلول", item: `${SITE_URL}/solutions` },
              {
                "@type": "ListItem",
                position: 3,
                name: loaderData.service.title,
                item: canonical,
              },
            ],
          }),
        },
      ],
    };
  },
  component: SolutionPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">هذا الحل غير موجود.</div>
  ),
});

function ServiceCta({ s }: { s: { ctaUrl: string | null; ctaLabel: string | null } }) {
  const className =
    "mt-8 inline-flex rounded-full bg-primary px-8 py-4 text-sm font-bold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5";
  if (s.ctaUrl) {
    return (
      <a href={s.ctaUrl} className={className}>
        {s.ctaLabel ?? "اطلب هذا الحل"}
      </a>
    );
  }
  return (
    <Link to="/request" className={className}>
      {s.ctaLabel ?? "اطلب هذا الحل"}
    </Link>
  );
}

/**
 * النموذج المصغّر داخل صفحة الخدمة: الخدمة الحالية تُربط بالطلب تلقائيًا،
 * وبعد اكتمال البيانات يُنتقل بالعميل إلى الخدمات المقترحة أسفل الصفحة.
 */
function ServiceLeadCapture({
  serviceTitle,
  slug,
  hasRelated,
}: {
  serviceTitle: string;
  slug: string;
  hasRelated: boolean;
}) {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div>
      <SmartLeadForm
        context={{
          service: serviceTitle,
          situation: slug,
          source: LEAD_SOURCES.servicePage,
          step: "service-page",
        }}
        intro={`اترك بياناتك ليتواصل معك فريق AMA BUSINESS SOLUTIONS حول «${serviceTitle}» ونقترح عليك ما يناسب وضعك.`}
        unlocked={unlocked}
        onUnlock={() => {
          setUnlocked(true);
          if (hasRelated) {
            document.getElementById("related-services")?.scrollIntoView({ behavior: "smooth" });
          }
        }}
      />
      {unlocked && (
        <p className="mt-4 text-sm text-muted-foreground">
          شكرًا لك، وصلتنا بياناتك.{" "}
          <Link to="/request" search={{ service: serviceTitle, source: LEAD_SOURCES.servicePage }}>
            <span className="font-semibold text-primary">أكمل تفاصيل طلبك</span>
          </Link>{" "}
          أو تصفّح الخدمات المقترحة أدناه.
        </p>
      )}
    </div>
  );
}

function SolutionPage() {
  const { service: s, others, category, relatedArticles } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        {/* الرأس */}
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Link to="/solutions" className="text-sm font-semibold text-primary">
                ← كل الحلول
              </Link>
              {s.category && (
                <span className="mt-5 block text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  {s.category}
                </span>
              )}
              <h1 className="font-display mt-3 text-3xl font-semibold leading-tight tracking-tight text-navy sm:text-4xl lg:text-[2.5rem]">
                {s.title}
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                {s.desc}
              </p>
              <ServiceCta s={s} />
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-3xl border border-hairline shadow-lift"
            >
              <img
                src={s.image}
                alt={`${s.title} — ${s.desc}`}
                width={800}
                height={600}
                className="img-editorial h-72 w-full object-cover lg:h-96"
              />
            </motion.div>
          </div>
        </section>

        {/* نموذج مصغّر مرتبط بهذه الخدمة تحديدًا — لا يعيد العميل اختيارها */}
        <section className="border-b border-hairline bg-mist py-10 lg:py-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <ServiceLeadCapture serviceTitle={s.title} slug={s.id} hasRelated={others.length > 0} />
          </div>
        </section>

        {/* نظرة عامة */}
        {s.intro && (
          <section className="py-16 lg:py-24">
            <div className="mx-auto max-w-3xl px-4 sm:px-6">
              <Reveal>
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                  نظرة عامة
                </span>
                <p className="font-display mt-5 text-2xl font-medium leading-[1.6] text-navy sm:text-3xl sm:leading-[1.55]">
                  {s.intro}
                </p>
              </Reveal>
            </div>
          </section>
        )}

        {/* ماذا نقدّم + النتائج المتوقعة */}
        {(s.includes.length > 0 || s.outcomes.length > 0) && (
          <section className="border-t border-hairline bg-mist py-16 lg:py-24">
            <div className="mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20">
              {s.includes.length > 0 && (
                <Reveal>
                  <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                    ماذا نقدّم ضمن هذا الحل؟
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    يعمل فريق AMA BUSINESS SOLUTIONS معك عبر هذه العناصر ضمن منظومة الخدمات
                    المتكاملة، بما يتناسب مع مرحلة مشروعك واحتياجه الفعلي في السوق السعودي.
                  </p>
                  <ol itemScope itemType="https://schema.org/ItemList" className="mt-8 space-y-0">
                    {s.includes.map((x: string, i: number) => (
                      <li
                        key={x}
                        itemProp="itemListElement"
                        itemScope
                        itemType="https://schema.org/ListItem"
                        className="flex items-baseline gap-4 border-b border-hairline py-4 first:pt-0 last:border-b-0"
                      >
                        <meta itemProp="position" content={String(i + 1)} />
                        <meta
                          itemProp="description"
                          content={`${x} — ضمن حل ${s.title} من AMA BUSINESS SOLUTIONS لرواد الأعمال والمنشآت الصغيرة في السعودية.`}
                        />
                        <span className="font-display shrink-0 text-sm text-primary" aria-hidden>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <h3
                          itemProp="name"
                          className="text-base font-normal leading-relaxed text-navy/85"
                        >
                          {x}
                        </h3>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-6 text-sm text-muted-foreground">
                    شاهد نماذج تنفيذ فعلية لهذه العناصر في{" "}
                    <Link to="/portfolio" className="font-semibold text-primary hover:underline">
                      أعمالنا
                    </Link>
                    .
                  </p>
                </Reveal>
              )}
              {s.outcomes.length > 0 && (
                <Reveal delay={0.06}>
                  <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                    القيمة المتوقعة لأعمالك
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    نتائج مرتبطة مباشرة بما يشمله الحل، تظهر تدريجيًا مع التنفيذ والمتابعة.
                  </p>
                  <ol itemScope itemType="https://schema.org/ItemList" className="mt-8 space-y-0">
                    {s.outcomes.map((x: string, i: number) => (
                      <li
                        key={x}
                        itemProp="itemListElement"
                        itemScope
                        itemType="https://schema.org/ListItem"
                        className="flex items-baseline gap-4 border-b border-hairline py-4 first:pt-0 last:border-b-0"
                      >
                        <meta itemProp="position" content={String(i + 1)} />
                        <meta
                          itemProp="description"
                          content={`${x} — نتيجة متوقعة من حل ${s.title} مع AMA BUSINESS SOLUTIONS.`}
                        />
                        <span className="font-display shrink-0 text-sm text-primary" aria-hidden>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <h4
                          itemProp="name"
                          className="text-base font-normal leading-relaxed text-navy/85"
                        >
                          {x}
                        </h4>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-6 text-sm text-muted-foreground">
                    اطّلع على{" "}
                    <Link to="/solutions" className="font-semibold text-primary hover:underline">
                      كل الحلول المتكاملة
                    </Link>{" "}
                    لتحديد ما يناسب مرحلة مشروعك.
                  </p>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {/* مقالات ذات صلة */}
        {category && <RelatedArticles articles={relatedArticles} category={category} />}

        {/* حلول أخرى */}
        {others.length > 0 && (
          <section id="related-services" className="scroll-mt-28 py-16 lg:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                خدمات أخرى قد تناسبك
              </h2>
              <div className="mt-8 flex flex-col">
                {others.map((o, i) => (
                  <Link
                    key={o.id}
                    to="/solutions/$slug"
                    params={{ slug: o.id }}
                    className="group flex items-center justify-between gap-4 border-b border-hairline py-5 text-navy transition-colors first:pt-0 last:border-b-0 hover:text-primary"
                  >
                    <span className="flex items-baseline gap-4">
                      <span
                        className="font-display text-sm text-primary/50 group-hover:text-primary"
                        aria-hidden
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-lg font-bold sm:text-xl">{o.title}</span>
                    </span>
                    <span
                      className="shrink-0 text-primary opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden
                    >
                      ←
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
