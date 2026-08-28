import { useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import { Link } from "@tanstack/react-router";
import { situations, LEAD_SOURCES, type Situation } from "@/data/journey";
import { resolveSelection, type ServicePillarTaxonomy } from "@/data/service-taxonomy";
import { SmartLeadForm } from "./smart-lead-form";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  motionDistance,
  motionDuration,
  motionEase,
  useReducedMotionSafe,
} from "@/lib/motion-tokens";
import { trackUiEvent } from "@/lib/ui-analytics";

const journeySteps = ["اختر احتياجك", "أكمل بياناتك", "استلم توصيتك"] as const;
const journeyStepsEn = ["Pick your need", "Fill your details", "Get your recommendation"] as const;

/**
 * رحلة الخدمة الذكية — جسر تحويل مختصر بين قسم الخدمات و"لماذا AMA":
 * يختار الزائر الحالة الأقرب له فتُحلّ إلى أدق عقدة حقيقية في التصنيف
 * المعتمد (خدمة فرعية، أو مجموعة، أو قطاع عند غياب تطابق أدق)، مع تمرير
 * سياق (الخدمة + الحالة + المصدر) إلى نموذج الطلب بلا إعادة اختيار.
 * لا ادعاء بوجود ذكاء اصطناعي: التوجيه قائم على ربط ثابت ومعلن.
 */
export function SmartJourney({ pillars }: { pillars: readonly ServicePillarTaxonomy[] }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const steps = isEn ? journeyStepsEn : journeySteps;
  const [selected, setSelected] = useState<Situation | null>(null);
  // التوصية لا تظهر قبل أن يشاركنا الزائر بياناته، فيصل الاحتياج إلى الفريق
  // حتى لو لم يكمل الطلب.
  const [unlocked, setUnlocked] = useState(false);
  const reduceMotion = useReducedMotionSafe();
  const match = selected
    ? resolveSelection(pillars, selected.pillarSlug, selected.groupSlug, selected.subServiceSlug)
    : undefined;
  // أدق مستوى فعلي وصلت إليه الحالة — خدمة فرعية إن وُجدت، وإلا مجموعة، وإلا القطاع.
  const matchNode = match?.subService ?? match?.group ?? match?.pillar;
  const matchTitle = matchNode ? (isEn ? matchNode.titleEn : matchNode.titleAr) : undefined;
  const matchDesc = match
    ? isEn
      ? (match.subService?.shortDescEn ?? match.pillar.descriptionEn)
      : (match.subService?.shortDescAr ?? match.pillar.descriptionAr)
    : undefined;
  const activeStep = unlocked && match ? 2 : selected ? 1 : 0;
  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: motionDuration.crossfade, ease: motionEase };

  return (
    <section
      id="smart-journey"
      aria-labelledby="smart-journey-title"
      className="relative isolate overflow-hidden border-y border-hairline bg-mist py-16 lg:py-24"
    >
      <span
        className="pointer-events-none absolute -right-24 top-8 h-72 w-72 rounded-full border-[3rem] border-primary/[0.035]"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-primary/[0.045] blur-3xl"
        aria-hidden
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-[2rem] border border-hairline bg-background shadow-lift lg:grid lg:grid-cols-[0.8fr_1.2fr]">
          <div className="relative isolate overflow-hidden bg-navy p-7 text-primary-foreground sm:p-10 lg:min-h-[34rem]">
            <span
              className="pointer-events-none absolute -left-12 top-10 -z-10 font-display text-[11rem] font-black leading-none text-white/[0.035]"
              aria-hidden
            >
              ?
            </span>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-sky">
              <span className="h-px w-6 bg-sky" aria-hidden />
              {isEn ? "Start from your need" : "ابدأ من احتياجك"}
            </span>
            <h2
              id="smart-journey-title"
              className="font-display mt-4 text-[clamp(1.65rem,3.2vw,2.5rem)] font-semibold leading-[1.28] tracking-[-0.025em] text-balance text-primary-foreground"
            >
              {isEn ? "What does your business need?" : "ما الذي تحتاجه أعمالك؟"}
            </h2>
            <p className="mt-4 max-w-[32rem] text-[0.95rem] leading-[1.9] text-pretty text-primary-foreground/70 sm:text-base">
              {isEn
                ? "Pick the situation closest to your need and we'll point you to the right solution."
                : "اختر الحالة الأقرب لاحتياجك وسنوجّهك إلى الحل المناسب."}
            </p>

            <div
              className="mt-10"
              aria-label={isEn ? "Service selection journey progress" : "تقدم رحلة اختيار الخدمة"}
            >
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {steps.map((label, index) => (
                  <div key={label} className="min-w-0">
                    <div className="h-1 overflow-hidden rounded-full bg-primary-foreground/15">
                      <motion.div
                        className="h-full origin-right rounded-full bg-sky"
                        initial={false}
                        animate={{ scaleX: index <= activeStep ? 1 : 0 }}
                        transition={transition}
                      />
                    </div>
                    <span
                      className={cn(
                        "mt-2 block truncate text-[0.6875rem] font-semibold sm:text-xs",
                        index <= activeStep ? "text-sky" : "text-primary-foreground/50",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")} · {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-7 sm:p-10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  {isEn ? "Diagnosis panel" : "لوحة التشخيص"}
                </span>
                <h3 className="font-display mt-2 text-xl font-semibold text-navy">
                  {isEn ? "Choose one description to start" : "اختر وصفًا واحدًا للبدء"}
                </h3>
              </div>
              <span
                className="grid h-10 min-w-10 place-items-center rounded-full bg-sky px-3 text-xs font-black tabular-nums text-primary"
                aria-hidden
              >
                {String(activeStep + 1).padStart(2, "0")}/03
              </span>
            </div>

            <LayoutGroup id="smart-journey-situations">
              <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
                {situations.map((s) => {
                  const active = selected?.id === s.id;
                  return (
                    <motion.button
                      layout
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelected(active ? null : s);
                        setUnlocked(false);
                        if (!active) trackUiEvent("smart_journey_select", { situation: s.id });
                      }}
                      aria-pressed={active}
                      {...(reduceMotion ? {} : { whileTap: { scale: 0.98 } })}
                      className={cn(
                        "relative isolate min-h-14 overflow-hidden rounded-2xl border px-4 py-3 text-start text-sm transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                        active
                          ? "border-primary font-bold text-primary shadow-soft"
                          : "border-hairline bg-background/60 text-navy/75 hover:border-primary hover:text-navy",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-situation"
                          className="absolute inset-0 -z-10 bg-background"
                          transition={transition}
                        />
                      )}
                      <span className="relative">{isEn ? s.labelEn : s.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </LayoutGroup>

            <p className="sr-only" aria-live="polite">
              {unlocked && match
                ? isEn
                  ? "Your details are in and the right recommendation is showing."
                  : "اكتملت البيانات وظهرت التوصية المناسبة."
                : selected
                  ? isEn
                    ? `Selected: ${selected.labelEn}. The next step is completing your details.`
                    : `تم اختيار: ${selected.label}. الخطوة التالية هي إكمال البيانات.`
                  : isEn
                    ? "Choose the situation closest to your need to get started."
                    : "اختر الحالة الأقرب لاحتياجك للبدء."}
            </p>

            <AnimatePresence mode="wait" initial={false}>
              {selected && !unlocked && (
                <motion.div
                  key={`form-${selected.id}`}
                  initial={{ opacity: 0, y: motionDistance.reveal }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={transition}
                  className="mt-8"
                >
                  <SmartLeadForm
                    context={{
                      situation: selected.id,
                      service: matchTitle ?? selected.label,
                      source: LEAD_SOURCES.smartJourney,
                      step: "smart-journey",
                    }}
                    onUnlock={() => {
                      setUnlocked(true);
                      trackUiEvent("smart_journey_recommendation", {
                        situation: selected.id,
                        service: selected.pillarSlug,
                      });
                    }}
                    unlocked={unlocked}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait" initial={false}>
              {selected && match && unlocked && (
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: motionDistance.reveal }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={transition}
                  className="mt-8 overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft"
                >
                  <div className="grid gap-0 sm:grid-cols-[0.8fr_1.2fr]">
                    <img
                      src={match.pillar.image}
                      alt={matchTitle ?? ""}
                      loading="lazy"
                      className="img-editorial h-40 w-full object-cover sm:h-full"
                    />
                    <div className="p-6 sm:p-8">
                      <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                        {isEn ? "Suggested solution" : "الحل المقترح"}
                      </span>
                      <h3 className="font-display mt-3 text-xl font-bold text-navy sm:text-2xl">
                        {matchTitle}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {matchDesc}
                      </p>
                      <div className="mt-6 flex flex-wrap gap-3">
                        <Link
                          to="/request"
                          search={{
                            pillar: match.pillar.slug,
                            group: match.group?.slug,
                            sub_service: match.subService?.slug,
                            situation: selected.id,
                            source: LEAD_SOURCES.smartJourney,
                          }}
                          className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary"
                        >
                          {isEn ? "Request this service" : "اطلب هذه الخدمة"}
                        </Link>
                        <Link
                          to="/solutions/$slug"
                          params={{ slug: match.pillar.slug }}
                          className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
                        >
                          {isEn ? "Explore the service" : "استكشف الخدمة"}
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
