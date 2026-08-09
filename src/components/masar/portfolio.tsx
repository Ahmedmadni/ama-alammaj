import { motion } from "motion/react";
import { Link } from "@tanstack/react-router";
import { useHorizontalCarousel } from "@/hooks/use-horizontal-carousel";
import { projects, type Project } from "@/data/projects";
import { SectionHeader, CarouselArrows } from "./section";
import { cn } from "@/lib/utils";

function hostOf(url: string) {
  try {
    return new URL(url).host.replace("www.", "");
  } catch {
    return url;
  }
}

export function BrowserFrame({
  project,
  className,
  imgClassName,
}: {
  project: Project;
  className?: string;
  imgClassName?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-hairline bg-background shadow-soft",
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-hairline bg-mist px-4 py-2.5">
        <span className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
          <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
          <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
        </span>
        <span
          dir="ltr"
          className="mx-auto max-w-[70%] truncate rounded-full bg-background px-3 py-1 text-[11px] text-muted-foreground"
        >
          {hostOf(project.url)}
        </span>
      </div>
      <div className="relative overflow-hidden bg-sky">
        {project.previewImage ? (
          <img
            src={project.previewImage}
            alt={`معاينة موقع ${project.title}`}
            loading="lazy"
            width={1440}
            height={900}
            className={cn(
              "aspect-[16/10] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]",
              imgClassName,
            )}
          />
        ) : (
          <div className="mesh-blue grid aspect-[16/10] w-full place-items-center">
            <span className="rounded-full bg-background/80 px-4 py-2 text-xs font-semibold text-primary">
              المعاينة غير متاحة — زر الموقع مباشرة
            </span>
          </div>
        )}
        <span className="pointer-events-none absolute inset-0 bg-primary/0 transition-colors duration-300 group-hover:bg-primary/5" />
      </div>
    </div>
  );
}

export function ProjectCard({ project, size = "lg" }: { project: Project; size?: "lg" | "sm" }) {
  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-background p-3 shadow-soft transition-shadow hover:shadow-lift sm:p-4"
    >
      <BrowserFrame project={project} />
      <div className="flex flex-1 flex-col gap-2 px-2 pb-1 pt-5">
        <span className="inline-flex w-fit rounded-full bg-sky px-3 py-1 text-[11px] font-semibold text-primary">
          {project.category}
        </span>
        <h3
          className={cn(
            "font-bold text-navy",
            size === "lg" ? "text-xl sm:text-2xl" : "text-lg",
          )}
        >
          {project.title}
        </h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{project.description}</p>
        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex w-fit items-center gap-2 pt-4 text-sm font-semibold text-primary"
        >
          زيارة الموقع
          <span className="transition-transform duration-300 group-hover:-translate-x-1" aria-hidden>
            ↖
          </span>
        </a>
      </div>
    </motion.article>
  );
}

export function PortfolioShowcase() {
  const c = useHorizontalCarousel({ autoPlay: true, interval: 6000 });
  const ordered = [...projects].sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);

  return (
    <section id="work" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="أعمالنا"
          title="نماذج من أعمالنا"
          subtitle="استكشف بعضًا من المشاريع الرقمية والمنصات والمتاجر التي عملنا على تصميمها وتطويرها."
          align="start"
          action={
            <div className="flex items-center gap-3">
              <Link
                to="/portfolio"
                className="hidden rounded-full border border-hairline px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary sm:inline-flex"
              >
                استعرض جميع أعمالنا
              </Link>
              <CarouselArrows
                onPrev={c.prev}
                onNext={c.next}
                atStart={c.atStart}
                atEnd={c.atEnd}
                className="hidden md:flex"
              />
            </div>
          }
        />
      </div>

      <div
        ref={c.ref}
        tabIndex={0}
        role="region"
        aria-label="معرض الأعمال"
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className={cn(
          "no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-4 pb-4 outline-none sm:px-6",
          c.dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        <div className="hidden shrink-0 lg:block lg:w-[max(0px,calc((100vw-80rem)/2))]" aria-hidden />
        {ordered.map((p) => (
          <div
            key={p.id}
            data-slide
            className="w-[85vw] shrink-0 snap-start sm:w-[70vw] lg:w-[44rem]"
          >
            <ProjectCard project={p} />
          </div>
        ))}
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl justify-center px-4 sm:px-6 sm:hidden">
        <Link
          to="/portfolio"
          className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy"
        >
          استعرض جميع أعمالنا
        </Link>
      </div>
    </section>
  );
}
