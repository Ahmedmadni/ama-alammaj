import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Navigation } from "@/components/masar/navigation";
import { Footer } from "@/components/masar/closing";
import { ProjectCard } from "@/components/masar/portfolio";
import { Reveal } from "@/components/masar/section";
import { sortProjects, type Project } from "@/data/projects";
import { listPublicProjects } from "@/lib/projects.functions";
import { SITE_URL } from "@/data/site";
import { cn } from "@/lib/utils";

const title = "أعمالنا | شركة العماج AMA — مواقع ومنصات ومتاجر رقمية";
const description =
  "استعرض المشاريع الرقمية والمنصات والمتاجر التي عملنا على تصميمها وتطويرها في شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";
const canonical = `${SITE_URL}/portfolio`;

export const Route = createFileRoute("/portfolio")({
  loader: () => listPublicProjects(),
  head: ({ loaderData }) => ({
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
          "@type": "CollectionPage",
          name: "أعمالنا | شركة العماج AMA",
          description,
          url: canonical,
          inLanguage: "ar",
          mainEntity: {
            "@type": "ItemList",
            name: "مشاريع شركة العماج AMA",
            itemListElement: ((loaderData ?? []) as Project[]).map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: p.title,
              url: p.url,
            })),
          },
        }),
      },
    ],
  }),
  component: PortfolioPage,
  errorComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">
      تعذّر تحميل الأعمال، حاول التحديث.
    </div>
  ),
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center px-4 text-navy">الصفحة غير موجودة</div>
  ),
});

function PortfolioPage() {
  const projects = Route.useLoaderData() as Project[];
  const [filter, setFilter] = useState<string>("الكل");
  const categories: string[] = Array.from(new Set(projects.map((p) => p.category)));
  const list = sortProjects(projects.filter((p) => filter === "الكل" || p.category === filter));

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main>
        <section className="mesh-blue border-b border-hairline pt-32 pb-14 lg:pt-40 lg:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="inline-flex rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
              أعمالنا
            </span>
            <h1 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight text-navy sm:text-4xl lg:text-5xl">
              نحوّل الأفكار إلى تجارب رقمية
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              مجموعة من المواقع والمنصات والمتاجر التي عملنا على تصميمها وتطويرها.
            </p>
          </div>
        </section>

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
              {["الكل", ...categories].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFilter(c)}
                  className={cn(
                    "whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors",
                    filter === c
                      ? "border-primary bg-sky font-semibold text-primary"
                      : "border-hairline text-navy/75 hover:border-primary hover:text-primary",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {list.map((p, i) => (
                <Reveal
                  key={p.id}
                  delay={(i % 3) * 0.05}
                  className={cn(p.featured && i === 0 && "md:col-span-2")}
                >
                  <ProjectCard project={p} size={p.featured && i === 0 ? "lg" : "sm"} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
