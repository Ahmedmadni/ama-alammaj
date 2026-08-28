import { useState } from "react";
import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { Reveal } from "@/components/masar/section";
import { SmartLeadForm } from "@/components/masar/smart-lead-form";
import { RelatedArticles } from "@/components/masar/related-articles";
import { LEAD_SOURCES } from "@/data/journey";
import { listServiceTaxonomy } from "@/lib/service-taxonomy.functions";
import { listPublicArticlesPage } from "@/lib/articles.functions";
import { categoryForService, labelsForService } from "@/data/article-categories";
import { SITE_URL } from "@/data/site";
import { useLanguage } from "@/lib/i18n";
import type { ServicePillarTaxonomy } from "@/data/service-taxonomy";

export const Route = createFileRoute("/solutions/$slug")({
  loader: async ({ params }) => {
    const pillars = await listServiceTaxonomy();
    const pillar = pillars.find((p) => p.slug === params.slug);
    if (!pillar) throw notFound();
    const others = pillars.filter((p) => p.slug !== pillar.slug);

    // مقالات ذات صلة بهذا القطاع تحديدًا — نفس آلية الربط الحالية
    // (article-categories.ts) التي تستخدم بالفعل slugs القطاعات الثلاثة
    // نفسها (admin-operations-support / marketing-market-research /
    // ai-digital-solutions) كمعرّف serviceId، فتعمل دون أي تعديل.
    const category = categoryForService(pillar.slug);
    const relatedLabels = labelsForService(pillar.slug);
    const relatedArticles = relatedLabels.length
      ? (
          await listPublicArticlesPage({
            data: { page: 1, pageSize: 3, categories: relatedLabels },
          })
        ).items
      : [];

    return { pillar, others, category, relatedArticles };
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
    const { pillar } = loaderData;
    const title = `${pillar.titleAr} | AMA BUSINESS SOLUTIONS`;
    const description =
      pillar.descriptionAr.length <= 155
        ? pillar.descriptionAr
        : `${pillar.descriptionAr.slice(0, 155).replace(/\s+\S*$/, "")}…`;
    const canonical = `${SITE_URL}/solutions/${params.slug}`;
    const allSubServices = pillar.groups.flatMap((g) => g.subServices);
    return {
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
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Service",
            name: pillar.titleAr,
            description: pillar.descriptionAr,
            url: canonical,
            areaServed: "SA",
            provider: {
              "@type": "ProfessionalService",
              name: "AMA BUSINESS SOLUTIONS",
              url: SITE_URL,
            },
            // الخدمات الفرعية الفعلية المعروضة على الصفحة — لا نصوص عامة
            // مُختلَقة، ولا الخدمات الست القديمة المسطّحة.
            ...(allSubServices.length > 0
              ? {
                  hasOfferCatalog: {
                    "@type": "OfferCatalog",
                    name: `خدمات ${pillar.titleAr}`,
                    itemListElement: allSubServices.map((s, i) => ({
                      "@type": "Offer",
                      position: i + 1,
                      itemOffered: {
                        "@type": "Service",
                        name: s.titleAr,
                        description: s.shortDescAr,
                        url: `${canonical}#${s.slug}`,
                      },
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
              { "@type": "ListItem", position: 3, name: pillar.titleAr, item: canonical },
            ],
          }),
        },
      ],
    };
  },
  component: PillarPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الصفحة، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">هذا الحل غير موجود.</div>
  ),
});

/**
 * النموذج المصغّر داخل صفحة القطاع: يُربط تلقائيًا بالقطاع الحالي، وبعد
 * اكتمال البيانات يُنتقل بالعميل إلى القطاعات الأخرى المقترحة أسفل الصفحة.
 */
function PillarLeadCapture({
  pillarTitle,
  slug,
  hasOthers,
  isEn,
}: {
  pillarTitle: string;
  slug: string;
  hasOthers: boolean;
  isEn: boolean;
}) {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div>
      <SmartLeadForm
        context={{
          service: pillarTitle,
          situation: slug,
          source: LEAD_SOURCES.servicePage,
          step: "service-page",
        }}
        intro={
          isEn
            ? `Leave your details and the AMA BUSINESS SOLUTIONS team will reach out about "${pillarTitle}" and suggest what fits your situation.`
            : `اترك بياناتك ليتواصل معك فريق AMA BUSINESS SOLUTIONS حول «${pillarTitle}» ونقترح عليك ما يناسب وضعك.`
        }
        unlocked={unlocked}
        onUnlock={() => {
          setUnlocked(true);
          if (hasOthers) {
            document.getElementById("related-pillars")?.scrollIntoView({ behavior: "smooth" });
          }
        }}
      />
      {unlocked && (
        <p className="mt-4 text-sm text-muted-foreground">
          {isEn ? "Thanks, we've received your details. " : "شكرًا لك، وصلتنا بياناتك. "}
          <Link to="/request" search={{ pillar: slug, source: LEAD_SOURCES.servicePage }}>
            <span className="font-semibold text-primary">
              {isEn ? "Complete your request" : "أكمل تفاصيل طلبك"}
            </span>
          </Link>{" "}
          {isEn ? "or browse other sectors below." : "أو تصفّح القطاعات المقترحة أدناه."}
        </p>
      )}
    </div>
  );
}

function PillarPage() {
  const { pillar, others, category, relatedArticles } = Route.useLoaderData() as {
    pillar: ServicePillarTaxonomy;
    others: readonly ServicePillarTaxonomy[];
    category: ReturnType<typeof categoryForService>;
    relatedArticles: Awaited<ReturnType<typeof listPublicArticlesPage>>["items"];
  };
  const { language } = useLanguage();
  const isEn = language === "en";
  const title = isEn ? pillar.titleEn : pillar.titleAr;
  const description = isEn ? pillar.descriptionEn : pillar.descriptionAr;

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        {/* الرأس */}
        <section className="mesh-blue border-b border-hairline pb-14 pt-32 lg:pb-20 lg:pt-40">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Link to="/solutions" className="text-sm font-semibold text-primary">
                {isEn ? "← All solutions" : "← كل الحلول"}
              </Link>
              <h1 className="font-display mt-3 text-3xl font-semibold leading-tight tracking-tight text-navy sm:text-4xl lg:text-[2.5rem]">
                {title}
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                {description}
              </p>
              <Link
                to="/request"
                search={{ pillar: pillar.slug }}
                className="mt-8 inline-flex rounded-full bg-primary px-8 py-4 text-sm font-bold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
              >
                {isEn ? "Request this sector's services" : "اطلب خدمات هذا القطاع"}
              </Link>
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden rounded-3xl border border-hairline shadow-lift"
            >
              <img
                src={pillar.image}
                alt=""
                aria-hidden
                width={800}
                height={600}
                className="img-editorial h-72 w-full object-cover lg:h-96"
              />
            </motion.div>
          </div>
        </section>

        {/* نموذج مصغّر مرتبط بهذا القطاع تحديدًا */}
        <section className="border-b border-hairline bg-mist py-10 lg:py-12">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <PillarLeadCapture
              pillarTitle={title}
              slug={pillar.slug}
              hasOthers={others.length > 0}
              isEn={isEn}
            />
          </div>
        </section>

        {/* مجموعات الخدمة والخدمات الفرعية الفعلية */}
        {pillar.groups.map((group, gi) => (
          <section
            key={group.slug}
            className={
              gi % 2 === 0 ? "py-16 lg:py-24" : "border-t border-hairline bg-mist py-16 lg:py-24"
            }
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <Reveal>
                <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                  {isEn ? group.titleEn : group.titleAr}
                </h2>
              </Reveal>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.subServices.map((sub, si) => (
                  <Reveal key={sub.slug} delay={(si % 3) * 0.05} className="h-full">
                    <div
                      id={sub.slug}
                      className="scroll-mt-28 flex h-full flex-col rounded-3xl border border-hairline bg-background p-6 shadow-soft"
                    >
                      <h3 className="text-lg font-bold text-navy">
                        {isEn ? sub.titleEn : sub.titleAr}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                        {isEn ? sub.shortDescEn : sub.shortDescAr}
                      </p>
                      {sub.isSelectable && (
                        <Link
                          to="/request"
                          search={{ pillar: pillar.slug, group: group.slug, sub_service: sub.slug }}
                          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                        >
                          {isEn ? "Request this service" : "اطلب هذه الخدمة"}
                          <span aria-hidden>←</span>
                        </Link>
                      )}
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        ))}

        {/* مقالات ذات صلة */}
        {category && <RelatedArticles articles={relatedArticles} category={category} />}

        {/* قطاعات أخرى */}
        {others.length > 0 && (
          <section id="related-pillars" className="scroll-mt-28 py-16 lg:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 className="font-display text-2xl font-bold text-navy sm:text-3xl">
                {isEn ? "Other sectors that may fit you" : "قطاعات أخرى قد تناسبك"}
              </h2>
              <div className="mt-8 flex flex-col">
                {others.map((o, i) => (
                  <Link
                    key={o.slug}
                    to="/solutions/$slug"
                    params={{ slug: o.slug }}
                    className="group flex items-center justify-between gap-4 border-b border-hairline py-5 text-navy transition-colors first:pt-0 last:border-b-0 hover:text-primary"
                  >
                    <span className="flex items-baseline gap-4">
                      <span
                        className="font-display text-sm text-primary/50 group-hover:text-primary"
                        aria-hidden
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-lg font-bold sm:text-xl">
                        {isEn ? o.titleEn : o.titleAr}
                      </span>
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
