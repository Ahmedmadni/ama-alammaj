import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { Link } from "@tanstack/react-router";
import ctaImage from "@/assets/cta-professional.jpg";
import { stats, assessmentQuestions, footerColumns, legalNote } from "@/data/site";
import type { Project } from "@/data/projects";
import { SectionHeader, Reveal } from "./section";
import { Logo } from "./navigation";
import { BrowserFrame } from "./portfolio";
import { cn } from "@/lib/utils";

function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / 1400, 1);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);
  return <span ref={ref}>+{n}</span>;
}

export function StatsBar() {
  return (
    <section className="py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-6 rounded-3xl bg-navy px-6 py-10 shadow-lift lg:grid-cols-4 lg:px-12">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <span className="block text-3xl font-black text-primary-foreground lg:text-4xl">
                <Counter value={s.value} />
              </span>
              <span className="mt-2 block text-xs text-primary-foreground/70 lg:text-sm">
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PartnerMarquee() {
  const items = Array.from({ length: 8 }, (_, i) => `شريك ${i + 1}`);
  const all = [...items, ...items];
  return (
    <section className="border-y border-hairline bg-mist py-10">
      <p className="text-center text-sm font-semibold text-muted-foreground">يثقون بنا</p>
      <div className="group mt-6 overflow-hidden">
        <motion.div
          className="flex w-max items-center gap-10"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        >
          {all.map((p, i) => (
            <span
              key={`${p}-${i}`}
              className="grid h-12 w-36 shrink-0 place-items-center rounded-xl border border-hairline bg-background text-xs font-semibold text-muted-foreground"
            >
              {p}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export function CaseStudies({ projects }: { projects: Project[] }) {
  const featured = projects.filter((p) => p.featured);
  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="قصص"
          title="قصص من أعمالنا"
          subtitle="لمحة عن سياق بعض المشاريع التي عملنا عليها."
          align="start"
        />
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {featured.slice(0, 3).map((p, i) => (
            <Reveal key={p.id} delay={i * 0.06}>
              <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-background p-3 shadow-soft">
                <BrowserFrame project={p} />
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <span className="text-xs font-semibold text-primary">{p.category}</span>
                  <h3 className="text-lg font-bold text-navy">{p.title}</h3>
                  <dl className="space-y-2 text-sm">
                    <div>
                      <dt className="font-semibold text-navy">الاحتياج</dt>
                      <dd className="text-muted-foreground">حضور رقمي واضح يعبّر عن المشروع.</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-navy">ما قدّمناه</dt>
                      <dd className="text-muted-foreground">{p.description}</dd>
                    </div>
                  </dl>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-auto pt-3 text-sm font-semibold text-primary"
                  >
                    زيارة الموقع ↖
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Assessment() {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const total = assessmentQuestions.length;
  const answered = Object.keys(answers).length;

  const recommendations = () => {
    const r: string[] = [];
    if (answers["brand"] !== "نعم") r.push("ابدأ ببناء الهوية");
    if (answers["ops"] !== "أنظمة منظمة") r.push("تحتاج إلى تنظيم العمليات");
    if (answers["web"] !== "نعم") r.push("تحتاج إلى تطوير حضورك الرقمي");
    if (answers["marketing"] !== "نعم") r.push("تحتاج إلى خطة تسويقية");
    if (answers["systems"] !== "نعم") r.push("قد تستفيد من تقييم الأنظمة المستخدمة");
    return r.length ? r : ["أساسك جيد — ركّز على القياس والتوسع المدروس"];
  };

  return (
    <section id="assessment" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="أداة تفاعلية"
          title="مقياس جاهزية المشروع"
          subtitle="أجب عن أسئلة سريعة لتحصل على صورة أولية عن أولوياتك."
        />

        <div className="mt-10 rounded-3xl border border-hairline bg-background p-6 shadow-soft sm:p-8">
          <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-mist">
            <motion.div
              className="h-full rounded-full bg-primary"
              animate={{ width: `${(answered / total) * 100}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>

          <div className="space-y-6">
            {assessmentQuestions.map((q) => (
              <fieldset key={q.id}>
                <legend className="text-sm font-bold text-navy">{q.q}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {q.options.map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: o }))}
                      className={cn(
                        "rounded-full border px-4 py-2 text-sm transition-colors",
                        answers[q.id] === o
                          ? "border-primary bg-sky font-semibold text-primary"
                          : "border-hairline text-navy/75 hover:border-primary hover:text-primary",
                      )}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDone(true)}
            disabled={answered < total}
            className="mt-8 w-full rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary disabled:opacity-40 sm:w-auto"
          >
            اعرض النتيجة
          </button>

          {done && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 rounded-2xl border border-hairline bg-sky p-6"
            >
              <h3 className="text-base font-bold text-navy">ملخص جاهزيتك</h3>
              <ul className="mt-3 space-y-2">
                {recommendations().map((r) => (
                  <li key={r} className="flex items-center gap-2 text-sm text-navy/85">
                    <span className="h-1.5 w-1.5 rounded-full bg-growth" aria-hidden />
                    {r}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                هذه النتائج إرشادية عامة وليست استشارة مالية أو قانونية أو مهنية.
              </p>
              <a
                href="#cta"
                className="mt-5 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
              >
                اطلب مناقشة النتائج
              </a>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}

export function CTASection() {
  return (
    <section id="cta" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-navy shadow-lift">
          <svg
            viewBox="0 0 1200 200"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full text-primary-foreground/5"
            aria-hidden
          >
            <path
              fill="currentColor"
              d="M0 200V120h60V90h40v30h50V60h30v60h60V40h40v80h70V70h50v50h60V20h30v100h70V80h40v40h60V50h35v70h60v-40h45v40h60V95h40v25h60V60h45v140z"
            />
          </svg>

          <div className="relative grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[1.1fr_0.9fr] lg:p-16">
            <div>
              <h2 className="text-2xl font-extrabold leading-snug text-primary-foreground sm:text-3xl lg:text-4xl">
                هل مشروعك مستعد للمرحلة التالية؟
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-loose text-primary-foreground/75 sm:text-base">
                ابدأ بتقييم احتياجات مشروعك، ودعنا نساعدك على ترتيب الأولويات واختيار الخطوة
                المناسبة.
              </p>
              <a
                href="#assessment"
                className="mt-8 inline-flex rounded-full bg-primary-foreground px-7 py-3.5 text-sm font-bold text-navy transition-transform hover:-translate-y-0.5"
              >
                احجز جلسة تعريفية
              </a>
            </div>
            <div className="overflow-hidden rounded-3xl border border-primary-foreground/10">
              <img
                src={ctaImage}
                alt="رجل أعمال سعودي يعمل على حاسب محمول في مكتب حديث بالرياض"
                loading="lazy"
                width={1200}
                height={912}
                className="h-64 w-full object-cover lg:h-80"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-navy pt-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 border-b border-primary-foreground/10 pb-12 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Logo tone="dark" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-primary-foreground/65">
              نساعد الشركات الناشئة والمنشآت الصغيرة على الانطلاق والتنظيم والنمو من خلال منظومة
              متكاملة.
            </p>
            <div className="mt-5 flex gap-2">
              {["in", "X", "ig", "yt"].map((s) => (
                <span
                  key={s}
                  className="grid h-9 w-9 place-items-center rounded-xl bg-primary-foreground/10 text-xs font-bold text-primary-foreground/80"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          {footerColumns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-bold text-primary-foreground">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <span className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground">
                      {l}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-6 py-8">
          <p className="text-xs leading-relaxed text-primary-foreground/45">{legalNote}</p>
          <div className="flex flex-col gap-3 text-xs text-primary-foreground/55 sm:flex-row sm:items-center sm:justify-between">
            <span>جميع الحقوق محفوظة © مسار</span>
            <div className="flex flex-wrap gap-4">
              <span>سياسة الخصوصية</span>
              <span>الشروط والأحكام</span>
              <span>نطاق الخدمات</span>
              <Link to="/portfolio" className="hover:text-primary-foreground">
                أعمالنا
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
