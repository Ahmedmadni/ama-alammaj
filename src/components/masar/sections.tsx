import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useHorizontalCarousel } from "@/hooks/use-horizontal-carousel";
import { solutions, growthStages, whyUs, processSteps, projectStages, systems } from "@/data/site";
import { SectionHeader, CarouselArrows, Reveal } from "./section";
import { cn } from "@/lib/utils";

const icons: Record<string, string> = {
  rocket: "M5 19l3-1 8-8a3 3 0 10-4-4l-8 8-1 3 2 2z",
  monitor: "M3 5h18v11H3zM8 20h8",
  trending: "M3 17l6-6 4 4 8-8M21 7v5h-5",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2m12 0h2M12 4v2m0 12v2",
  layers: "M12 3l9 5-9 5-9-5 9-5zM3 14l9 5 9-5",
  users: "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 7a3 3 0 100 6 3 3 0 000-6zM21 19v-1a4 4 0 00-3-3.9",
};

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d={icons[name] ?? icons["layers"]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Solutions() {
  const c = useHorizontalCarousel({ autoPlay: true, interval: 3800 });
  return (
    <section id="solutions" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="الحلول"
          title="حلول متكاملة تدعم كل جانب من مشروعك"
          subtitle="اختر ما يناسبك من حلول مصممة لتساعدك على التركيز على النمو."
          align="start"
          action={
            <CarouselArrows
              onPrev={c.prev}
              onNext={c.next}
              atStart={c.atStart}
              atEnd={c.atEnd}
              className="hidden md:flex"
            />
          }
        />
      </div>
      <div
        ref={c.ref}
        tabIndex={0}
        role="region"
        aria-label="الحلول"
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className={cn(
          "no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 outline-none sm:px-6",
          c.dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        <div className="hidden shrink-0 lg:block lg:w-[max(0px,calc((100vw-80rem)/2))]" aria-hidden />
        {solutions.map((s) => (
          <motion.article
            key={s.id}
            data-slide
            whileHover={{ y: -6 }}
            className="group flex w-[78vw] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft transition-shadow hover:shadow-lift sm:w-[22rem]"
          >
            {s.image && (
              <img
                src={s.image}
                alt=""
                loading="lazy"
                width={800}
                height={600}
                className="h-36 w-full object-cover"
              />
            )}
            <div className="flex flex-1 flex-col p-6">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky text-primary">
                <Icon name={s.icon} />
              </span>
              <h3 className="mt-4 text-lg font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                اعرف المزيد
                <span className="transition-transform group-hover:-translate-x-1" aria-hidden>
                  ←
                </span>
              </span>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export function GrowthJourney() {
  const [active, setActive] = useState(0);
  const c = useHorizontalCarousel();
  return (
    <section id="journey" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="مراحل النمو"
          title="رحلة نمو مشروعك"
          subtitle="نرافقك في كل مرحلة من فكرة المشروع إلى التوسع والنمو"
        />
        <div className="mt-10 flex items-center justify-center">
          <CarouselArrows onPrev={c.prev} onNext={c.next} atStart={c.atStart} atEnd={c.atEnd} />
        </div>
      </div>

      <div
        ref={c.ref}
        tabIndex={0}
        role="region"
        aria-label="مراحل النمو"
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 outline-none sm:px-6 lg:justify-center"
      >
        {growthStages.map((s, i) => {
          const isActive = active === i;
          return (
            <motion.button
              key={s.no}
              data-slide
              type="button"
              onClick={() => setActive(i)}
              animate={{ scale: isActive ? 1 : 0.95, opacity: isActive ? 1 : 0.65 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.3 }}
              className={cn(
                "w-[74vw] shrink-0 snap-center rounded-3xl border bg-background p-6 text-start sm:w-[19rem]",
                isActive ? "border-primary shadow-lift" : "border-hairline shadow-soft",
              )}
            >
              <span className="text-2xl font-black text-primary/25">{s.no}</span>
              <h3 className="mt-2 text-xl font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.short}</p>
              <AnimatePresence initial={false}>
                {isActive && (
                  <motion.ul
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    {s.details.map((d) => (
                      <li key={d} className="mt-2 flex items-center gap-2 text-sm text-navy/80">
                        <span className="h-1.5 w-1.5 rounded-full bg-growth" aria-hidden />
                        {d}
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-6 flex justify-center gap-2">
        {growthStages.map((s, i) => (
          <button
            key={s.no}
            type="button"
            aria-label={`المرحلة ${s.title}`}
            onClick={() => setActive(i)}
            className={cn(
              "h-2 rounded-full transition-all",
              active === i ? "w-6 bg-primary" : "w-2 bg-hairline",
            )}
          />
        ))}
      </div>
    </section>
  );
}

export function WhyUsGrid() {
  return (
    <section id="why-us" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="لماذا مسار"
          title="حلول مترابطة صُممت حول احتياجات مشروعك"
          align="start"
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {whyUs.map((f, i) => {
            const variant = i === 0 ? "navy" : i % 3 === 1 ? "sky" : "white";
            return (
              <Reveal
                key={f.title}
                delay={i * 0.05}
                className={cn(i === 0 && "md:col-span-2", i === 3 && "md:col-span-2")}
              >
                <motion.div
                  whileHover={{ y: -5 }}
                  className={cn(
                    "flex h-full flex-col justify-between gap-6 rounded-3xl border p-7",
                    variant === "navy" && "border-navy bg-navy text-primary-foreground shadow-lift",
                    variant === "sky" && "border-hairline bg-sky text-navy",
                    variant === "white" && "border-hairline bg-background text-navy shadow-soft",
                  )}
                >
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      variant === "navy" ? "text-primary-foreground/70" : "text-primary",
                    )}
                  >
                    {f.metric}
                  </span>
                  <h3 className="text-xl font-bold leading-snug">{f.title}</h3>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function ProcessTimeline() {
  return (
    <section className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader eyebrow="كيف نعمل" title="رحلة واضحة من الاحتياج إلى التنفيذ" />
        <div className="relative mt-14">
          <span className="absolute inset-x-0 top-5 hidden h-px bg-hairline lg:block" aria-hidden />
          <motion.span
            className="absolute inset-y-auto top-5 hidden h-px origin-right bg-primary lg:block lg:inset-x-0"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            aria-hidden
          />
          <ol className="grid gap-8 lg:grid-cols-5">
            {processSteps.map((s, i) => (
              <Reveal key={s.no} delay={i * 0.08}>
                <li className="relative flex gap-4 lg:block">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-primary bg-background text-xs font-bold text-primary">
                    {s.no}
                  </span>
                  <div className="lg:mt-5">
                    <h3 className="text-base font-bold text-navy">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function ProjectStages() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="نقطة البداية"
          title="أين أنت الآن؟"
          subtitle="اختر مرحلتك لتظهر لك الحلول المناسبة."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {projectStages.map((s, i) => {
            const isOpen = open === s.id;
            return (
              <Reveal key={s.id} delay={i * 0.05}>
                <motion.button
                  type="button"
                  whileHover={{ y: -6 }}
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  aria-expanded={isOpen}
                  className={cn(
                    "flex h-full w-full flex-col rounded-3xl border p-6 text-start transition-shadow",
                    isOpen
                      ? "border-primary bg-sky shadow-lift"
                      : "border-hairline bg-background shadow-soft hover:shadow-lift",
                  )}
                >
                  <h3 className="text-lg font-bold text-navy">{s.title}</h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        {s.services.map((x) => (
                          <li key={x} className="mt-2 flex items-center gap-2 text-sm text-navy/80">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
                            {x}
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                  <span className="mt-6 text-sm font-semibold text-primary">
                    {isOpen ? "إخفاء الحلول" : "عرض الحلول المناسبة"}
                  </span>
                </motion.button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function SystemsCarousel() {
  const c = useHorizontalCarousel({ autoPlay: true, interval: 4500 });
  return (
    <section id="systems" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="البرامج والأنظمة"
          title="اختر الأدوات المناسبة قبل أن تستثمر فيها"
          subtitle="نرشّح الأنظمة حسب احتياجك، وندرّب فريقك على استخدامها."
          align="start"
          action={
            <CarouselArrows
              onPrev={c.prev}
              onNext={c.next}
              atStart={c.atStart}
              atEnd={c.atEnd}
              className="hidden md:flex"
            />
          }
        />
      </div>
      <div
        ref={c.ref}
        tabIndex={0}
        role="region"
        aria-label="البرامج والأنظمة"
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 outline-none sm:px-6"
      >
        <div className="hidden shrink-0 lg:block lg:w-[max(0px,calc((100vw-80rem)/2))]" aria-hidden />
        {systems.map((s, i) => (
          <motion.article
            key={s.title}
            data-slide
            whileHover={{ y: -5 }}
            className="w-[76vw] shrink-0 snap-start overflow-hidden rounded-3xl border border-hairline bg-background p-5 shadow-soft sm:w-[21rem]"
          >
            <div className="mb-5 rounded-2xl border border-hairline bg-mist p-4" aria-hidden>
              <div className="space-y-2">
                <div className="h-2 w-1/3 rounded-full bg-primary/40" />
                <div className="flex gap-2">
                  <div className="h-14 w-1/3 rounded-lg bg-sky" />
                  <div className="h-14 flex-1 rounded-lg bg-background" />
                </div>
                <div className="h-2 w-2/3 rounded-full bg-hairline" />
                <div className="h-2 w-1/2 rounded-full bg-hairline" />
              </div>
            </div>
            <span className="text-xs font-semibold text-primary">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-1 text-base font-bold text-navy">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
