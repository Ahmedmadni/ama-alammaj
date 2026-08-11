import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Navigation } from "@/components/masar/navigation";
import { Footer, CTASection } from "@/components/masar/closing";
import { Reveal } from "@/components/masar/section";
import { listPublicServices } from "@/lib/services.functions";

export const Route = createFileRoute("/solutions/$slug")({
  loader: async ({ params }) => {
    const services = await listPublicServices();
    const service = services.find((s) => s.id === params.slug);
    if (!service) throw notFound();
    const others = services.filter((x) => x.id !== service.id).slice(0, 3);
    return { service, others };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [{ title: "الحل غير موجود | AMA" }, { name: "robots", content: "noindex" }],
      };
    }
    const title = `${loaderData.service.title} | AMA`;
    const description = loaderData.service.intro.slice(0, 155);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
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

function SolutionPage() {
  const { service: s, others } = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pb-12 pt-32 lg:pb-16 lg:pt-40">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Link to="/solutions" className="text-sm font-semibold text-primary">
                ← كل الحلول
              </Link>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight text-navy sm:text-4xl lg:text-5xl">
                {s.title}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-loose text-muted-foreground">
                {s.intro}
              </p>
              {s.ctaUrl ? (
                <a
                  href={s.ctaUrl}
                  className="mt-8 inline-flex rounded-full bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
                >
                  {s.ctaLabel ?? "اطلب هذا الحل"}
                </a>
              ) : (
                <Link
                  to="/request"
                  className="mt-8 inline-flex rounded-full bg-primary px-7 py-3.5 text-sm font-bold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
                >
                  {s.ctaLabel ?? "اطلب هذا الحل"}
                </Link>
              )}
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
                className="img-editorial h-64 w-full object-cover lg:h-80"
              />
            </motion.div>
          </div>
        </section>

        {(s.includes.length > 0 || s.outcomes.length > 0) && (
          <section className="py-14 lg:py-20">
            <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2">
              {s.includes.length > 0 && (
                <Reveal>
                  <div className="h-full rounded-3xl border border-hairline bg-background p-7 shadow-soft">
                    <h2 className="text-xl font-bold text-navy">ماذا نقدّم؟</h2>
                    <ul className="mt-5 space-y-3">
                      {s.includes.map((x: string) => (
                        <li key={x} className="flex items-start gap-3 text-sm text-navy/80">
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                            aria-hidden
                          />
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}
              {s.outcomes.length > 0 && (
                <Reveal delay={0.06}>
                  <div className="h-full rounded-3xl border border-navy bg-navy p-7 text-primary-foreground shadow-lift">
                    <h2 className="text-xl font-bold">القيمة المتوقعة لأعمالك</h2>
                    <ul className="mt-5 space-y-3">
                      {s.outcomes.map((x: string) => (
                        <li
                          key={x}
                          className="flex items-start gap-3 text-sm text-primary-foreground/80"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-foreground/70"
                            aria-hidden
                          />
                          {x}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}
            </div>
          </section>
        )}

        {others.length > 0 && (
          <section className="pb-14 lg:pb-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 className="text-lg font-bold text-navy">خدمات أخرى قد تناسبك</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {others.map((o) => (
                  <Link
                    key={o.id}
                    to="/solutions/$slug"
                    params={{ slug: o.id }}
                    className="group rounded-2xl border border-hairline bg-background p-5 text-navy shadow-soft transition-colors hover:border-primary hover:text-primary"
                  >
                    <span className="text-sm font-bold">{o.title}</span>
                    <span
                      className="mt-2 block h-px w-6 bg-hairline transition-all duration-300 group-hover:w-12 group-hover:bg-primary"
                      aria-hidden
                    />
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
