import { motion } from "motion/react";
import heroTeam from "@/assets/hero-team.jpg";
import { trustStrip } from "@/data/site";

const floatingCards = [
  { label: "فكرة", top: "6%", side: "start", delay: 0 },
  { label: "هوية", top: "26%", side: "end", delay: 0.6 },
  { label: "موقع", top: "46%", side: "start", delay: 1.2 },
  { label: "نظام", top: "62%", side: "end", delay: 0.3 },
  { label: "تسويق", top: "80%", side: "start", delay: 0.9 },
  { label: "نمو", top: "92%", side: "end", delay: 1.5 },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 lg:pt-36 lg:pb-24">
      <div className="mesh-blue pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute -start-24 top-24 h-72 w-72 rounded-full bg-sky blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-background/70 px-4 py-1.5 text-xs font-semibold text-primary backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-growth" aria-hidden />
            منصة سعودية لحلول الأعمال والنمو
          </span>

          <h1 className="mt-6 text-3xl font-extrabold leading-[1.25] tracking-tight text-navy sm:text-4xl lg:text-[3.4rem] lg:leading-[1.2]">
            كل ما يحتاجه مشروعك
            <br />
            <span className="text-primary">للانطلاق والنمو…</span>
            <br />
            في مكان واحد
          </h1>

          <p className="mt-6 max-w-xl text-base leading-loose text-muted-foreground sm:text-lg">
            نساعد الشركات الناشئة والمنشآت الصغيرة على بناء أساس منظم، وصناعة حضور احترافي، واختيار
            الحلول المناسبة، وتطوير أعمالها من خلال منظومة متكاملة تجمع بين التنظيم والتقنية
            والتصميم والتسويق ودعم التشغيل.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#cta"
              className="rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lift transition-all hover:bg-secondary"
            >
              ابدأ رحلة مشروعك
            </a>
            <a
              href="#solutions"
              className="rounded-full border border-hairline bg-background px-7 py-3.5 text-sm font-semibold text-navy transition-all hover:border-primary hover:text-primary"
            >
              استكشف الحلول
            </a>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-lg"
        >
          <div
            className="absolute -inset-6 -z-10 rounded-[3rem] bg-sky/70 blur-2xl"
            aria-hidden
          />
          <svg
            viewBox="0 0 400 400"
            className="pointer-events-none absolute -end-8 -top-8 -z-10 h-40 w-40 text-primary/10"
            aria-hidden
          >
            <path
              fill="currentColor"
              d="M200 0l40 120 120-40-80 100 80 100-120-40-40 120-40-120-120 40 80-100L40 80l120 40z"
            />
          </svg>

          <div className="overflow-hidden rounded-[2rem] border border-hairline bg-background shadow-lift">
            <img
              src={heroTeam}
              alt="رجل أعمال سعودي وسيدة أعمال سعودية يعملان معًا على حاسب محمول في مكتب حديث بالرياض"
              width={1200}
              height={1408}
              className="h-[420px] w-full object-cover object-top sm:h-[520px]"
            />
          </div>

          {floatingCards.map((c) => (
            <motion.span
              key={c.label}
              className="absolute hidden rounded-2xl border border-hairline bg-background/90 px-4 py-2 text-xs font-semibold text-navy shadow-soft backdrop-blur lg:block"
              style={{ top: c.top, [c.side === "start" ? "insetInlineStart" : "insetInlineEnd"]: "-8%" }}
              animate={{ y: [0, -9, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: c.delay }}
            >
              {c.label}
            </motion.span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export function TrustStrip() {
  return (
    <section className="border-y border-hairline bg-mist">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden px-4 sm:px-6 lg:grid-cols-4">
        {trustStrip.map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
            className="flex flex-col gap-1 px-2 py-6 text-center lg:px-6 lg:text-start"
          >
            <span className="text-sm font-bold text-navy">{item.title}</span>
            <span className="text-xs leading-relaxed text-muted-foreground">{item.desc}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
