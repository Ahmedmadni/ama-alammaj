import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { testimonials } from "@/data/site";
import { SectionHeader } from "./section";

const avatarThemes = [
  { bg: "#E8F1FC", cloth: "#F7FAFF", thobe: "#0756A8", band: "#0B2540" },
  { bg: "#E9F5EF", cloth: "#FFFFFF", thobe: "#12694A", band: "#123B2C" },
  { bg: "#F3EFFB", cloth: "#FBF8FF", thobe: "#3F3D8F", band: "#221F4D" },
  { bg: "#FBF1E6", cloth: "#FFFDF9", thobe: "#8A5A21", band: "#3A2610" },
  { bg: "#EAF3F6", cloth: "#F8FCFD", thobe: "#155E75", band: "#0B3542" },
];

/** هوية شخصية بأسلوب فيكتور مسطّح لكل عميل (رجل بالزي السعودي). */
function VectorAvatar({ index, name }: { index: number; name: string }) {
  const t = avatarThemes[index % avatarThemes.length]!;
  return (
    <svg
      viewBox="0 0 96 96"
      className="h-14 w-14 shrink-0 rounded-2xl"
      role="img"
      aria-label={`صورة رمزية لـ ${name}`}
    >
      <rect width="96" height="96" rx="22" fill={t.bg} />
      {/* الكتفان والثوب */}
      <path d="M20 96c0-16 12.5-26 28-26s28 10 28 26z" fill={t.thobe} />
      {/* الشماغ الخلفي */}
      <path d="M28 40c0-13 9-23 20-23s20 10 20 23v20c0 9-6 14-11 15l-9 3-9-3c-5-1-11-6-11-15z" fill={t.cloth} />
      {/* الوجه */}
      <path d="M36 38h24v20a12 12 0 0 1-24 0z" fill="#D9A97C" />
      {/* اللحية */}
      <path d="M36 52a12 12 0 0 0 24 0v6a12 12 0 0 1-24 0z" fill={t.band} opacity="0.75" />
      {/* العينان */}
      <circle cx="43" cy="46" r="2" fill={t.band} />
      <circle cx="53" cy="46" r="2" fill={t.band} />
      {/* العقال */}
      <rect x="28" y="30" width="40" height="7" rx="3.5" fill={t.band} />
    </svg>
  );
}

/** آراء العملاء — شريط ظهور: لا يظهر الكرت التالي إلا بعد اختفاء السابق تمامًا. */
export function Testimonials() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = testimonials.length;

  const go = useCallback((d: 1 | -1) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5000);
    return () => clearInterval(t);
  }, [paused, n]);

  const t = testimonials[i]!;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="bg-mist py-20 lg:py-28"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="آراء العملاء"
          title="ماذا يقول من عملنا معهم"
          subtitle="نماذج توضيحية لتجارب عملاء في مراحل مختلفة من رحلة النمو."
        />

        <div className="relative mt-10 min-h-[18rem] overflow-hidden rounded-3xl border border-hairline bg-background p-6 shadow-soft sm:p-10">
          {/* mode="wait" يضمن اكتمال خروج الرأي السابق قبل دخول التالي */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.figure
              key={t.id}
              initial={{ opacity: 0, x: -80, filter: "blur(4px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: 80, filter: "blur(4px)" }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              itemScope
              itemType="https://schema.org/Review"
            >
              <span className="text-4xl leading-none text-primary/25" aria-hidden>
                ❞
              </span>
              <blockquote
                itemProp="reviewBody"
                className="mt-2 text-base leading-loose text-navy sm:text-lg"
              >
                {t.quote}
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <VectorAvatar index={i} name={t.name} />
                <span className="flex flex-col">
                  <span className="text-sm font-bold text-navy" itemProp="author">
                    {t.name}
                  </span>
                  <span className="text-xs text-muted-foreground">{t.role}</span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between">
            <div className="flex gap-2">
              {testimonials.map((x, idx) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setI(idx)}
                  aria-label={`رأي رقم ${idx + 1}`}
                  aria-current={idx === i}
                  className={
                    idx === i
                      ? "h-2 w-7 rounded-full bg-primary transition-all"
                      : "h-2 w-2 rounded-full bg-hairline transition-all hover:bg-primary/50"
                  }
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="الرأي التالي"
                className="grid h-10 w-10 place-items-center rounded-full border border-hairline text-navy transition-colors hover:border-primary hover:text-primary"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="الرأي السابق"
                className="grid h-10 w-10 place-items-center rounded-full border border-hairline text-navy transition-colors hover:border-primary hover:text-primary"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
