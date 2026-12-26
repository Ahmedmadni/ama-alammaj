import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { forwardLeadToSheet } from "@/lib/leads.functions";
import { attachReferralIfAny } from "@/lib/referral";
import { LEAD_SOURCES } from "@/data/journey";
import { budgetOptions, projectStages, contact, assessmentQuestions } from "@/data/site";
import { SERVICE_TAXONOMY, type ServicePillarTaxonomy } from "@/data/service-taxonomy";
import { useLanguage } from "@/lib/i18n";
import { fetchMyCustomerProfile } from "@/lib/customer-profile";
import { mergeRequestPrefill, type RequestContactField } from "@/lib/request-prefill";
import { createDraftSubmitCoordinator } from "@/lib/draft-submit-coordinator";
import { emitSubmittedRequestCommunication } from "@/lib/communications/request-automation.functions";
import { SectionHeader } from "./section";
import { cn } from "@/lib/utils";

/**
 * روابط قديمة كانت تحمل ?service=<عنوان> — إما اسم أحد القطاعات الثلاثة
 * الحالية حرفيًا (يُطابَق مباشرة)، أو عنوان إحدى الخدمات الست القديمة
 * المسطّحة (تُعاد إلى أقرب خدمة فرعية حقيقية في التصنيف الجديد). لا تُختلَق
 * أي مطابقة لا أساس فعلي لها — "الكفاءات والفرق" القديمة تُحلّ إلى القطاع
 * فقط لعدم وجود خدمة فرعية موظّفين مقابلة في التصنيف المعتمد.
 */
const LEGACY_SERVICE_MAP: Record<
  string,
  { pillarSlug: string; groupSlug?: string; subServiceSlug?: string }
> = {
  "حلول الشركات الناشئة": {
    pillarSlug: "admin-operations-support",
    groupSlug: "institutional-structuring",
    subServiceSlug: "process-restructuring",
  },
  "الحلول الرقمية": {
    pillarSlug: "ai-digital-solutions",
    groupSlug: "software-digital-experiences",
    subServiceSlug: "app-development",
  },
  "حلول التسويق والنمو": {
    pillarSlug: "marketing-market-research",
    groupSlug: "marketing-execution",
    subServiceSlug: "marketing-services",
  },
  "دعم التنظيم والتشغيل": {
    pillarSlug: "admin-operations-support",
    groupSlug: "institutional-structuring",
    subServiceSlug: "workflow-development",
  },
  "البرامج والأنظمة": {
    pillarSlug: "ai-digital-solutions",
    groupSlug: "software-digital-experiences",
    subServiceSlug: "software-tech-solutions",
  },
  "الكفاءات والفرق": { pillarSlug: "admin-operations-support" },
};

export function legacyServiceToSelection(value: string) {
  const pillar = SERVICE_TAXONOMY.find((p) => p.titleAr === value || p.titleEn === value);
  if (pillar) return { pillarSlug: pillar.slug };
  return LEGACY_SERVICE_MAP[value];
}

type FormState = {
  name: string;
  phone: string;
  email: string;
  company: string;
  pillarSlug: string;
  groupSlug: string;
  subServiceSlug: string;
  stage: string;
  budget: string;
  message: string;
};

const firstPillar = SERVICE_TAXONOMY[0]!;
const firstGroup = firstPillar.groups[0]!;
const firstSub = firstGroup.subServices[0]!;

const empty: FormState = {
  name: "",
  phone: "",
  email: "",
  company: "",
  pillarSlug: firstPillar.slug,
  groupSlug: firstGroup.slug,
  subServiceSlug: firstSub.slug,
  stage: projectStages[0]?.title ?? "",
  budget: budgetOptions[0] ?? "",
  message: "",
};

const fieldClass =
  "w-full rounded-2xl border border-hairline bg-background px-4 py-3 text-sm text-navy outline-none transition-colors placeholder:text-muted-foreground focus:border-primary";

/** سؤال "ما مرحلة مشروعك؟" وحده متعدد الاختيار؛ بقية أسئلة المقياس أحادية. */
const STAGE_QUESTION_ID = "stage";
const MULTI_VALUE_DELIM = "، ";

function toggleMultiValue(current: string | undefined, option: string): string {
  const values = current ? current.split(MULTI_VALUE_DELIM).filter(Boolean) : [];
  const next = values.includes(option) ? values.filter((v) => v !== option) : [...values, option];
  return next.join(MULTI_VALUE_DELIM);
}

function isMultiSelected(current: string | undefined, option: string): boolean {
  return (current ?? "").split(MULTI_VALUE_DELIM).includes(option);
}

function recommendationsFrom(a: Record<string, string>) {
  const r: string[] = [];
  if (a["brand"] && a["brand"] !== "نعم") r.push("ابدأ ببناء الهوية التجارية");
  if (a["ops"] && a["ops"] !== "أنظمة منظمة") r.push("تحتاج إلى تنظيم العمليات");
  if (a["web"] && a["web"] !== "نعم") r.push("تحتاج إلى تطوير حضورك الرقمي");
  if (a["marketing"] && a["marketing"] !== "نعم") r.push("تحتاج إلى خطة تسويقية واضحة");
  if (a["systems"] && a["systems"] !== "نعم") r.push("قد تستفيد من تقييم الأنظمة المستخدمة");
  return r.length ? r : ["أساسك جيد — ركّز على القياس والتوسع المدروس"];
}

function pillarOf(slug: string): ServicePillarTaxonomy {
  return SERVICE_TAXONOMY.find((p) => p.slug === slug) ?? firstPillar;
}

/**
 * قسم موحّد: مقياس جاهزية المشروع + نموذج طلب الخدمة، بتحديد ثلاثي المستوى
 * (القطاع ← مجموعة الخدمة ← الخدمة الفرعية) مطابق للتصنيف المعتمد.
 */
export function ServiceRequestForm({
  presetPillar,
  presetGroup,
  presetSubService,
  legacyPresetService,
  situation,
  source,
}: {
  presetPillar?: string | undefined;
  presetGroup?: string | undefined;
  presetSubService?: string | undefined;
  legacyPresetService?: string | undefined;
  situation?: string | undefined;
  source?: string | undefined;
} = {}) {
  const { language, t } = useLanguage();
  const isEn = language === "en";

  const [form, setForm] = useState<FormState>(() => {
    // أولوية: القيم الصريحة الجديدة (pillar/group/sub_service)، ثم رابط
    // قديم (?service=) عبر المحوّل أعلاه، ثم الافتراضي.
    const resolved =
      presetPillar && SERVICE_TAXONOMY.some((p) => p.slug === presetPillar)
        ? { pillarSlug: presetPillar, groupSlug: presetGroup, subServiceSlug: presetSubService }
        : legacyPresetService
          ? legacyServiceToSelection(legacyPresetService)
          : undefined;
    if (!resolved) return empty;
    const pillar = pillarOf(resolved.pillarSlug);
    const group = pillar.groups.find((g) => g.slug === resolved.groupSlug) ?? pillar.groups[0];
    const sub =
      group?.subServices.find((s) => s.slug === resolved.subServiceSlug) ?? group?.subServices[0];
    return {
      ...empty,
      pillarSlug: pillar.slug,
      groupSlug: group?.slug ?? "",
      subServiceSlug: sub?.slug ?? "",
    };
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const touchedContactFields = useRef(new Set<RequestContactField>());
  const draftCoordinator = useRef(createDraftSubmitCoordinator());

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user || cancelled) return;
      const profile = await fetchMyCustomerProfile();
      if (cancelled) return;
      setForm((current) =>
        mergeRequestPrefill(
          current,
          {
            email: data.user?.email ?? "",
            name: profile?.fullName ?? "",
            phone: profile?.phone ?? data.user?.phone ?? "",
            company: profile?.company ?? "",
          },
          touchedContactFields.current,
        ),
      );
    })().catch(() => {
      // Prefill is progressive enhancement; anonymous and offline flows stay unchanged.
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const total = assessmentQuestions.length;
  const answered = Object.keys(answers).length;
  const recs = useMemo(() => (answered ? recommendationsFrom(answers) : []), [answers, answered]);

  const activePillar = pillarOf(form.pillarSlug);
  const activeGroup =
    activePillar.groups.find((g) => g.slug === form.groupSlug) ?? activePillar.groups[0];
  const activeSub = activeGroup?.subServices.find((s) => s.slug === form.subServiceSlug);
  const serviceLabel = activeSub
    ? isEn
      ? activeSub.titleEn
      : activeSub.titleAr
    : isEn
      ? activePillar.titleEn
      : activePillar.titleAr;

  const leadSource = source || LEAD_SOURCES.directRequest;

  // ملف تعريف مسودة لهذا الزائر فقط، يعيش في sessionStorage (لا بيانات حساسة،
  // مجرد معرّف عشوائي)؛ هو المفتاح الوحيد الذي يسمح بتحديث مسودته على الخادم.
  const draftToken = useRef<string | null>(null);
  if (draftToken.current === null && typeof window !== "undefined") {
    const key = "ama-draft-token";
    let t2 = sessionStorage.getItem(key);
    if (!t2) {
      t2 = crypto.randomUUID();
      sessionStorage.setItem(key, t2);
    }
    draftToken.current = t2;
  }

  // أحدث لقطة من النموذج، ليقرأها حافظ المسودة عند مغادرة الصفحة دون
  // إعادة تسجيل المستمعات مع كل ضغطة مفتاح.
  const latest = useRef({ form, serviceLabel, situation, leadSource, sent });
  latest.current = { form, serviceLabel, situation, leadSource, sent };

  const saveDraft = useCallback(() => {
    const {
      form: f,
      serviceLabel: sl,
      situation: sit,
      leadSource: src,
      sent: done,
    } = latest.current;
    const token = draftToken.current;
    // لا نُنشئ سجلات مجهولة بلا فائدة: لا بد من معرّف واحد على الأقل.
    if (done || !token) return Promise.resolve();
    if (!f.name.trim() && !f.phone.trim() && !f.email.trim()) return Promise.resolve();

    return draftCoordinator.current.queueSave(async () => {
      try {
        await supabase.rpc("save_lead_draft", {
          _token: token,
          _name: f.name.trim(),
          _phone: f.phone.trim(),
          _email: f.email.trim(),
          _company: f.company.trim(),
          _service: sl,
          _situation: sit ?? "",
          _message: f.message.trim(),
          _source: src,
          _step: f.message.trim() ? "تفاصيل الطلب" : "إكمال بيانات التواصل",
          _pillar_slug: f.pillarSlug,
          _service_group_slug: f.groupSlug,
          _sub_service_slug: f.subServiceSlug,
        });
        await attachReferralIfAny(token);
      } catch {
        /* المسودة مساعدة فقط ولا يجوز أن تُفشل تجربة الزائر */
      }
    });
  }, []);

  // حفظ عند اللحظات المهمة فقط (لا مع كل حرف): مغادرة الصفحة أو إخفاء التبويب.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void saveDraft();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", saveDraft);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", saveDraft);
      void saveDraft();
    };
  }, [saveDraft]);

  const onFieldBlur = () => void saveDraft();

  const set = (k: keyof FormState, v: string) => {
    // Editing the cleared form starts a new request, not the previous receipt.
    setSent(false);
    if (["name", "phone", "email", "company"].includes(k)) {
      touchedContactFields.current.add(k as RequestContactField);
    }
    setForm((f) => ({ ...f, [k]: v }));
  };

  const selectPillar = (pillarSlug: string) => {
    const pillar = pillarOf(pillarSlug);
    const group = pillar.groups[0];
    const sub = group?.subServices[0];
    setForm((f) => ({
      ...f,
      pillarSlug,
      groupSlug: group?.slug ?? "",
      subServiceSlug: sub?.slug ?? "",
    }));
    setTimeout(onFieldBlur, 0);
  };

  const selectGroup = (groupSlug: string) => {
    const group = activePillar.groups.find((g) => g.slug === groupSlug);
    const sub = group?.subServices[0];
    setForm((f) => ({ ...f, groupSlug, subServiceSlug: sub?.slug ?? "" }));
    setTimeout(onFieldBlur, 0);
  };

  const selectSubService = (subServiceSlug: string) => {
    set("subServiceSlug", subServiceSlug);
    setTimeout(onFieldBlur, 0);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error(isEn ? "Name and phone number are required" : "الاسم ورقم الجوال مطلوبان");
      return;
    }
    const submissionReady = draftCoordinator.current.beginSubmission();
    setSending(true);
    if (!(await submissionReady)) return;

    const assessLines = assessmentQuestions
      .filter((q) => answers[q.id])
      .map((q) => `${q.q} ${answers[q.id]}`);

    const message = [
      form.message.trim(),
      assessLines.length ? `— مقياس الجاهزية —\n${assessLines.join("\n")}` : "",
      recs.length ? `— التوصيات —\n${recs.join(" · ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    // يُرقّي مسودة هذا الزائر إلى طلب مكتمل بدل إنشاء سجل مكرر،
    // أو يُنشئ طلبًا جديدًا مباشرة إن لم تكن هناك مسودة.
    let submitError: unknown;
    try {
      const { error } = await supabase.rpc("submit_lead_draft", {
        _token: draftToken.current!,
        _name: form.name.trim(),
        _phone: form.phone.trim(),
        _email: form.email.trim(),
        _company: form.company.trim(),
        _service: serviceLabel,
        _situation: situation ?? "",
        _stage: answers["stage"] || form.stage,
        _budget: form.budget,
        _message: message,
        _source: leadSource,
        _pillar_slug: form.pillarSlug,
        _service_group_slug: form.groupSlug,
        _sub_service_slug: form.subServiceSlug,
      });
      submitError = error;
    } catch (error) {
      submitError = error;
    }
    if (submitError) {
      draftCoordinator.current.resumeAutosave();
      setSending(false);
      console.error("submit_lead_draft failed", submitError);
      toast.error(
        isEn ? "Couldn't send your request, please try again" : "تعذّر إرسال الطلب، حاول مرة أخرى",
      );
      return;
    }
    const submittedDraftToken = draftToken.current!;
    await attachReferralIfAny(submittedDraftToken);
    void emitSubmittedRequestCommunication({ data: { draftToken: submittedDraftToken } }).catch(
      () => {},
    );
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("ama-draft-token");
      draftToken.current = crypto.randomUUID();
      sessionStorage.setItem("ama-draft-token", draftToken.current);
    }
    void forwardLeadToSheet({
      data: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        company: form.company.trim() || null,
        service: serviceLabel,
        message: message || null,
        source: leadSource,
      },
    }).catch(() => {});
    // The previous token has been retired. Do not let a late blur/pagehide
    // save its fields under the new token before React renders the cleared form.
    latest.current = { ...latest.current, form: empty, sent: true };
    setSent(true);
    setForm(empty);
    draftCoordinator.current.resumeAutosave();
    setSending(false);
    toast.success(
      isEn
        ? "Your request was received, we'll be in touch soon"
        : "تم استلام طلبك، سنتواصل معك قريبًا",
    );
  };

  return (
    <section id="request" aria-labelledby="request-title" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={isEn ? "Start now" : "ابدأ الآن"}
          title={isEn ? "Readiness check & service request" : "مقياس الجاهزية وطلب الخدمة"}
          subtitle={
            isEn
              ? "Answer a few quick questions to see your priorities, then send your request in the same form — we'll get back to you with a clear next step."
              : "أجب عن أسئلة سريعة لتعرف أولوياتك، ثم أرسل طلبك في النموذج نفسه — سنعود إليك بخطوة واضحة."
          }
        />

        <form
          onSubmit={onSubmit}
          className="mt-10 space-y-10 rounded-3xl border border-hairline bg-background p-6 shadow-soft sm:p-8"
        >
          {/* الخطوة الأولى: مقياس الجاهزية */}
          <div>
            <h3 className="text-base font-bold text-navy">
              {isEn ? "1. Your project's readiness check" : "١. مقياس جاهزية مشروعك"}
            </h3>
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-mist">
              <motion.div
                className="h-full rounded-full bg-primary"
                animate={{ width: `${(answered / total) * 100}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>

            <div className="mt-6 space-y-6">
              {assessmentQuestions.map((q) => {
                const isStage = q.id === STAGE_QUESTION_ID;
                return (
                  <fieldset key={q.id}>
                    <legend className="text-sm font-bold text-navy">
                      {q.q}
                      {isStage && (
                        <span className="mr-2 text-xs font-normal text-muted-foreground">
                          (يمكنك اختيار أكثر من مرحلة)
                        </span>
                      )}
                    </legend>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {q.options.map((o) => {
                        const active = isStage
                          ? isMultiSelected(answers[q.id], o)
                          : answers[q.id] === o;
                        return (
                          <button
                            key={o}
                            type="button"
                            onClick={() =>
                              setAnswers((a) => ({
                                ...a,
                                [q.id]: isStage ? toggleMultiValue(a[q.id], o) : o,
                              }))
                            }
                            aria-pressed={active}
                            className={cn(
                              "rounded-full border px-4 py-2 text-sm transition-colors",
                              active
                                ? "border-primary bg-sky font-semibold text-primary"
                                : "border-hairline text-navy/75 hover:border-primary hover:text-primary",
                            )}
                          >
                            {o}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>

            {answered > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-2xl border border-hairline bg-sky p-5"
              >
                <h4 className="text-sm font-bold text-primary">ملخص أولي لأولوياتك</h4>
                <ul className="mt-3 space-y-2">
                  {recs.map((r) => (
                    <li key={r} className="flex items-center gap-2 text-sm text-navy/85">
                      <span className="h-1.5 w-1.5 rounded-full bg-growth" aria-hidden />
                      {r}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  هذه النتائج إرشادية عامة وليست استشارة مالية أو قانونية أو مهنية، وسترافق طلبك
                  تلقائيًا.
                </p>
              </motion.div>
            )}
          </div>

          {/* الخطوة الثانية: بيانات الطلب */}
          <div>
            <h3 className="text-base font-bold text-navy">
              {isEn ? "2. Service request details" : "٢. بيانات طلب الخدمة"}
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Name *" : "الاسم *"}
                </span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder={isEn ? "Full name" : "الاسم الكامل"}
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Phone number *" : "رقم الجوال *"}
                </span>
                <input
                  required
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder="05xxxxxxxx"
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">{t("email")}</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder="name@example.com"
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Company name" : "اسم المنشأة"}
                </span>
                <input
                  value={form.company}
                  onChange={(e) => set("company", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder={isEn ? "Company or project name" : "اسم الشركة أو المشروع"}
                  className={cn(fieldClass, "mt-2")}
                />
              </label>

              {/* المستوى الأول: القطاع الرئيسي */}
              <label className="block">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Primary sector" : "القطاع الرئيسي"}
                </span>
                <select
                  value={form.pillarSlug}
                  onChange={(e) => selectPillar(e.target.value)}
                  className={cn(fieldClass, "mt-2")}
                >
                  {SERVICE_TAXONOMY.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {isEn ? p.titleEn : p.titleAr}
                    </option>
                  ))}
                </select>
              </label>

              {/* المستوى الثاني: مجموعة الخدمة، محصورة بقطاع المستوى الأول */}
              <label className="block">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Service group" : "مجموعة الخدمة"}
                </span>
                <select
                  value={form.groupSlug}
                  onChange={(e) => selectGroup(e.target.value)}
                  className={cn(fieldClass, "mt-2")}
                >
                  {activePillar.groups.map((g) => (
                    <option key={g.slug} value={g.slug}>
                      {isEn ? g.titleEn : g.titleAr}
                    </option>
                  ))}
                </select>
              </label>

              {/* المستوى الثالث: الخدمة الفرعية، محصورة بمجموعة المستوى الثاني */}
              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Sub-service" : "الخدمة الفرعية"}
                </span>
                <select
                  value={form.subServiceSlug}
                  onChange={(e) => selectSubService(e.target.value)}
                  className={cn(fieldClass, "mt-2")}
                >
                  {activeGroup?.subServices.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {isEn ? s.titleEn : s.titleAr}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Approximate budget" : "الميزانية التقريبية"}
                </span>
                <select
                  value={form.budget}
                  onChange={(e) => set("budget", e.target.value)}
                  className={cn(fieldClass, "mt-2")}
                >
                  {budgetOptions.map((b) => (
                    <option key={b}>{b}</option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-navy">
                  {isEn ? "Request details" : "تفاصيل الطلب"}
                </span>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => set("message", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder={
                    isEn
                      ? "Briefly describe what you need and when you'd like to start"
                      : "اكتب باختصار ما تحتاجه ومتى ترغب بالبدء"
                  }
                  className={cn(fieldClass, "mt-2 resize-none")}
                />
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={sending}
              className="rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary disabled:opacity-50"
            >
              {sending
                ? isEn
                  ? "Sending..."
                  : "جارٍ الإرسال..."
                : isEn
                  ? "Send request with readiness result"
                  : "إرسال الطلب مع نتيجة المقياس"}
            </button>
            <a
              href={`https://wa.me/${contact.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-hairline px-7 py-3.5 text-center text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
            >
              {isEn ? "Or contact us on WhatsApp" : "أو تواصل عبر واتساب"}
            </a>
          </div>

          {sent && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-hairline bg-sky p-4 text-sm text-navy"
            >
              {isEn
                ? "Your request was received. The AMA BUSINESS SOLUTIONS team will contact you within one business day."
                : "تم استلام طلبك بنجاح، سيتواصل معك فريق AMA BUSINESS SOLUTIONS خلال يوم عمل."}
            </motion.p>
          )}
        </form>
      </div>
    </section>
  );
}
