import { useMemo, useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { Link } from "@tanstack/react-router";
import { useHorizontalCarousel } from "@/hooks/use-horizontal-carousel";
import type { Project } from "@/data/projects";
import { SectionHeader, CarouselArrows } from "./section";
import { cn } from "@/lib/utils";
import { motionDuration, motionEase, useReducedMotionSafe } from "@/lib/motion-tokens";
import { useScrollStoryEnabled } from "./stacked-sections";
import { useLanguage } from "@/lib/i18n";

function hostOf(url: string) {
  try {
    return new URL(url).host.replace("www.", "");
  } catch {
    return url;
  }
}

/** ترتيب عشوائي ثابت خلال اليوم (يتطابق بين الخادم والمتصفح لتفادي اختلاف الترطيب). */
function shuffleDaily<T extends { id: string }>(items: T[]): T[] {
  const day = Math.floor(Date.now() / 86_400_000);
  let seed = day * 2654435761;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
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
  const { language } = useLanguage();
  const isEn = language === "en";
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
            alt={
              isEn
                ? `Screenshot of ${project.title} — ${project.category}, delivered by AMA BUSINESS SOLUTIONS`
                : `لقطة من ${project.title} — ${project.category} من تنفيذ AMA BUSINESS SOLUTIONS`
            }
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
              {isEn
                ? "Preview unavailable — visit the site directly"
                : "المعاينة غير متاحة — زر الموقع مباشرة"}
            </span>
          </div>
        )}
        <span className="pointer-events-none absolute inset-0 bg-primary/0 transition-colors duration-300 group-hover:bg-primary/5" />
      </div>
    </div>
  );
}

export function ProjectCard({
  project,
  size = "lg",
  withStory = false,
  scrollPreview = false,
}: {
  project: Project;
  size?: "lg" | "sm";
  withStory?: boolean;
  scrollPreview?: boolean;
}) {
  const reduceMotion = useReducedMotionSafe();
  const { language } = useLanguage();
  const isEn = language === "en";

  return (
    <motion.article
      {...(reduceMotion ? {} : { whileHover: { y: -6 } })}
      transition={{ duration: motionDuration.crossfade, ease: motionEase }}
      itemScope
      itemType="https://schema.org/CreativeWork"
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-background p-3 shadow-soft transition-shadow hover:shadow-lift sm:p-4"
    >
      {scrollPreview ? (
        <ScrollProjectPreview project={project} />
      ) : (
        <BrowserFrame project={project} />
      )}
      <div className="flex flex-1 flex-col gap-2 px-2 pb-1 pt-5">
        <span className="inline-flex w-fit rounded-full bg-sky px-3 py-1 text-[11px] font-semibold text-primary">
          {project.category}
        </span>
        <h3
          itemProp="name"
          className={cn("font-bold text-navy", size === "lg" ? "text-xl sm:text-2xl" : "text-lg")}
        >
          {project.title}
        </h3>
        <p
          itemProp="description"
          className="text-sm leading-[1.85] text-pretty text-muted-foreground"
        >
          {project.description}
        </p>

        {withStory && (
          <dl className="mt-3 grid gap-3 rounded-2xl bg-mist p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-navy">{isEn ? "The need" : "الاحتياج"}</dt>
              <dd className="mt-1 text-muted-foreground">
                {isEn
                  ? "A clear digital presence that represents the project and makes it easy for customers to reach it."
                  : "حضور رقمي واضح يعبّر عن المشروع ويسهّل الوصول للعميل."}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">
                {isEn ? "What we delivered" : "ما قدّمناه"}
              </dt>
              <dd className="mt-1 text-muted-foreground">{project.description}</dd>
            </div>
          </dl>
        )}

        <a
          href={project.url}
          target="_blank"
          rel="noopener noreferrer"
          itemProp="url"
          className="mt-auto inline-flex w-fit items-center gap-2 pt-4 text-sm font-semibold text-primary"
        >
          <span>{isEn ? `Visit ${project.title}` : `زيارة موقع ${project.title}`}</span>
          <span
            className="transition-transform duration-300 group-hover:-translate-x-1"
            aria-hidden
          >
            ↖
          </span>
        </a>
      </div>
    </motion.article>
  );
}

/** معاينة progressive enhancement للرئيسية؛ لا تُنشأ مراقبة تمرير في بقية بطاقات المشاريع. */
function ScrollProjectPreview({ project }: { project: Project }) {
  const previewRef = useRef<HTMLDivElement>(null);
  const storyEnabled = useScrollStoryEnabled(768);
  const { scrollYProgress } = useScroll({
    target: previewRef,
    offset: ["start end", "end start"],
  });
  // حركة داخل إطار المشروع فقط؛ لا تغيّر موضع البطاقة ولا تسبب layout shift.
  const previewY = useTransform(scrollYProgress, [0, 1], [-10, 10]);
  const previewScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.015, 1, 1.015]);
  const curtainScale = useTransform(scrollYProgress, [0.02, 0.34], [1, 0]);

  return (
    <div ref={previewRef} className="relative overflow-hidden rounded-2xl">
      <motion.div
        style={storyEnabled ? { y: previewY, scale: previewScale } : {}}
        className={cn(storyEnabled && "will-change-transform")}
      >
        <BrowserFrame project={project} />
      </motion.div>
      <motion.span
        aria-hidden
        style={storyEnabled ? { scaleY: curtainScale } : {}}
        className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 rounded-2xl bg-primary"
      />
    </div>
  );
}

/** قسم موحّد: أعمالنا + قصص من أعمالنا في كاروسيل واحد مع زر عرض الكل. */
export function PortfolioShowcase({ projects }: { projects: Project[] }) {
  const c = useHorizontalCarousel({ autoPlay: false, loop: false });
  const ordered = useMemo(() => shuffleDaily(projects), [projects]);
  const { language } = useLanguage();
  const isEn = language === "en";

  return (
    <section id="work" aria-labelledby="work-title" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={isEn ? "Our work" : "أعمالنا"}
          title={isEn ? "Our work and project stories" : "أعمالنا وقصص من مشاريعنا"}
          subtitle={
            isEn
              ? "Websites, stores, and platforms we designed and built — with a glimpse of each project's need and what we delivered."
              : "مواقع ومتاجر ومنصات صمّمناها وطوّرناها — مع لمحة عن احتياج كل مشروع وما قدّمناه فيه."
          }
          align="start"
          action={
            <div className="flex items-center gap-3">
              <Link
                to="/portfolio"
                className="hidden rounded-full border border-hairline px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary sm:inline-flex"
              >
                {isEn ? "View all work" : "عرض كافة الأعمال"}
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
        aria-label={isEn ? "Work gallery" : "معرض الأعمال"}
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className={cn(
          "no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-4 pb-4 outline-none sm:px-6",
          c.dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {ordered.map((p) => (
          <div
            key={p.id}
            data-slide
            className="w-[85vw] shrink-0 snap-start sm:w-[70vw] lg:w-[44rem]"
          >
            <ProjectCard project={p} withStory />
          </div>
        ))}
      </div>

      <div className="mx-auto mt-8 flex max-w-7xl justify-center px-4 sm:px-6 sm:hidden">
        <Link
          to="/portfolio"
          className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy"
        >
          {isEn ? "View all work" : "عرض كافة الأعمال"}
        </Link>
      </div>
    </section>
  );
}
