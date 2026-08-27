import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { forwardLeadToSheet } from "@/lib/leads.functions";
import { attachReferralIfAny } from "@/lib/referral";
import { LEAD_SOURCES } from "@/data/journey";
import {
  solutions,
  budgetOptions,
  projectStages,
  contact,
  assessmentQuestions,
  serviceExtraFields,
} from "@/data/site";
import { SERVICE_PILLARS, pillarForService } from "@/data/service-pillars";
import { SectionHeader } from "./section";
import { cn } from "@/lib/utils";

/** الخدمة الفرعية الفعلية — الوحدة القابلة للطلب فعليًا، لا الفئة التنظيمية. */
const subServiceTitles = solutions.map((s) => s.title);

function firstServiceOfPillar(pillarId: string): string {
  const pillar = SERVICE_PILLARS.find((p) => p.id === pillarId);
  const match = solutions.find((s) => pillar?.slugs.includes(s.id));
  return match?.title ?? subServiceTitles[0] ?? "";
}

type FormState = {
  name: string;
  phone: string;
  email: string;
  company: string;
  /** الفئة التنظيمية الرئيسية (تصفية العرض فقط) — لا تُرسَل كخدمة الطلب نفسها. */
  pillarId: string;
  /** الخدمة الفرعية الفعلية المطلوبة — القيمة التي تُرسَل وتُخزَّن مع الطلب. */
  service: string;
  stage: string;
  budget: string;
  message: string;
};

const empty: FormState = {
  name: "",
  phone: "",
  email: "",
  company: "",
  pillarId: SERVICE_PILLARS[0]?.id ?? "",
  service: firstServiceOfPillar(SERVICE_PILLARS[0]?.id ?? ""),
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

/**
 * قسم موحّد: مقياس جاهزية المشروع + نموذج طلب الخدمة.
 * تتكيّف حقول النموذج مع نوع الخدمة المختارة، وتُرفق نتائج المقياس مع الطلب.
 */
export function ServiceRequestForm({
  presetService,
  situation,
  source,
}: {
  presetService?: string | undefined;
  situation?: string | undefined;
  source?: string | undefined;
} = {}) {
  const [form, setForm] = useState<FormState>(() => {
    // القادم من صفحة خدمة فرعية محددة (؟service=<عنوان الخدمة الفعلي>) يُثبَّت
    // في الحقلين معًا: الخدمة نفسها، وفئتها الرئيسية المطابقة تلقائيًا.
    if (presetService && subServiceTitles.includes(presetService)) {
      const matchedSolution = solutions.find((s) => s.title === presetService);
      const pillarId = matchedSolution
        ? (pillarForService(matchedSolution.id)?.id ?? empty.pillarId)
        : empty.pillarId;
      return { ...empty, pillarId, service: presetService };
    }
    return empty;
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const total = assessmentQuestions.length;
  const answered = Object.keys(answers).length;
  const extraFields = useMemo(() => serviceExtraFields[form.service] ?? [], [form.service]);
  const recs = useMemo(() => (answered ? recommendationsFrom(answers) : []), [answers, answered]);

  const leadSource = source || LEAD_SOURCES.directRequest;

  // ملف تعريف مسودة لهذا الزائر فقط، يعيش في sessionStorage (لا بيانات حساسة،
  // مجرد معرّف عشوائي)؛ هو المفتاح الوحيد الذي يسمح بتحديث مسودته على الخادم.
  const draftToken = useRef<string | null>(null);
  if (draftToken.current === null && typeof window !== "undefined") {
    const key = "ama-draft-token";
    let t = sessionStorage.getItem(key);
    if (!t) {
      t = crypto.randomUUID();
      sessionStorage.setItem(key, t);
    }
    draftToken.current = t;
  }

  // أحدث لقطة من النموذج، ليقرأها حافظ المسودة عند مغادرة الصفحة دون
  // إعادة تسجيل المستمعات مع كل ضغطة مفتاح.
  const latest = useRef({ form, situation, leadSource, sent });
  latest.current = { form, situation, leadSource, sent };

  const saveDraft = useCallback(async () => {
    const { form: f, situation: sit, leadSource: src, sent: done } = latest.current;
    // لا نُنشئ سجلات مجهولة بلا فائدة: لا بد من معرّف واحد على الأقل.
    if (done) return;
    if (!f.name.trim() && !f.phone.trim() && !f.email.trim()) return;
    if (!draftToken.current) return;
    try {
      await supabase.rpc("save_lead_draft", {
        _token: draftToken.current!,
        _name: f.name.trim(),
        _phone: f.phone.trim(),
        _email: f.email.trim(),
        _company: f.company.trim(),
        _service: f.service,
        _situation: sit ?? "",
        _message: f.message.trim(),
        _source: src,
        _step: f.message.trim() ? "تفاصيل الطلب" : "إكمال بيانات التواصل",
      });
      await attachReferralIfAny(draftToken.current);
    } catch {
      /* المسودة مساعدة فقط ولا يجوز أن تُفشل تجربة الزائر */
    }
  }, []);

  // حفظ عند اللحظات المهمة فقط (لا مع كل حرف): مغادرة الصفحة أو إخفاء التبويب.
  // ملاحظة: أحداث المغادرة غير موثوقة لأن المتصفح قد يُنهي الطلب غير المتزامن
  // قبل اكتماله، لذلك الاعتماد الأساسي على الحفظ عند مغادرة الحقول (onBlur).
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

  /** يُستدعى عند مغادرة حقل مؤثر — يحفظ فقط إذا توفّر معرّف للعميل. */
  const onFieldBlur = () => void saveDraft();

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("الاسم ورقم الجوال مطلوبان");
      return;
    }
    setSending(true);

    const extraLines = extraFields
      .filter((f) => extras[f.id])
      .map((f) => `${f.label}: ${extras[f.id]}`);
    const assessLines = assessmentQuestions
      .filter((q) => answers[q.id])
      .map((q) => `${q.q} ${answers[q.id]}`);

    const message = [
      form.message.trim(),
      extraLines.length ? `— تفاصيل الخدمة —\n${extraLines.join("\n")}` : "",
      assessLines.length ? `— مقياس الجاهزية —\n${assessLines.join("\n")}` : "",
      recs.length ? `— التوصيات —\n${recs.join(" · ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    // يُرقّي مسودة هذا الزائر إلى طلب مكتمل بدل إنشاء سجل مكرر،
    // أو يُنشئ طلبًا جديدًا مباشرة إن لم تكن هناك مسودة.
    const { error } = await supabase.rpc("submit_lead_draft", {
      _token: draftToken.current!,
      _name: form.name.trim(),
      _phone: form.phone.trim(),
      _email: form.email.trim(),
      _company: form.company.trim(),
      _service: form.service,
      _situation: situation ?? "",
      _stage: answers["stage"] || form.stage,
      _budget: form.budget,
      _message: message,
      _source: leadSource,
    });
    setSending(false);
    if (error) {
      toast.error("تعذّر إرسال الطلب، حاول مرة أخرى");
      return;
    }
    // نسبة الإحالة تُثبَّت قبل تدوير الرمز، وإلا فقدنا المفتاح الذي يصل
    // المسودة بصاحب رابط الإحالة.
    await attachReferralIfAny(draftToken.current);
    // المسودة أصبحت طلبًا مُرسَلًا: نبدأ رمزًا جديدًا حتى لا يُحدَّث الطلب لاحقًا.
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("ama-draft-token");
      draftToken.current = crypto.randomUUID();
      sessionStorage.setItem("ama-draft-token", draftToken.current);
    }
    // تحويل آمن (اختياري) إلى Google Sheet من جهة الخادم — لا يعطّل النموذج إن لم يُضبط.
    void forwardLeadToSheet({
      data: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        company: form.company.trim() || null,
        service: form.service,
        message: message || null,
        source: leadSource,
      },
    }).catch(() => {});
    setSent(true);
    setForm(empty);
    setExtras({});
    toast.success("تم استلام طلبك، سنتواصل معك قريبًا");
  };

  return (
    <section id="request" aria-labelledby="request-title" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="ابدأ الآن"
          title="مقياس الجاهزية وطلب الخدمة"
          subtitle="أجب عن أسئلة سريعة لتعرف أولوياتك، ثم أرسل طلبك في النموذج نفسه — سنعود إليك بخطوة واضحة."
        />

        <form
          onSubmit={onSubmit}
          className="mt-10 space-y-10 rounded-3xl border border-hairline bg-background p-6 shadow-soft sm:p-8"
        >
          {/* الخطوة الأولى: مقياس الجاهزية */}
          <div>
            <h3 className="text-base font-bold text-navy">١. مقياس جاهزية مشروعك</h3>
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
            <h3 className="text-base font-bold text-navy">٢. بيانات طلب الخدمة</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-semibold text-navy">الاسم *</span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder="الاسم الكامل"
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">رقم الجوال *</span>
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
                <span className="text-sm font-semibold text-navy">البريد الإلكتروني</span>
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
                <span className="text-sm font-semibold text-navy">اسم المنشأة</span>
                <input
                  value={form.company}
                  onChange={(e) => set("company", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder="اسم الشركة أو المشروع"
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">الفئة</span>
                <select
                  value={form.pillarId}
                  onChange={(e) => {
                    const pillarId = e.target.value;
                    setForm((f) => ({ ...f, pillarId, service: firstServiceOfPillar(pillarId) }));
                    setExtras({});
                    setTimeout(onFieldBlur, 0);
                  }}
                  className={cn(fieldClass, "mt-2")}
                >
                  {SERVICE_PILLARS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">الخدمة المطلوبة</span>
                <select
                  value={form.service}
                  onChange={(e) => {
                    set("service", e.target.value);
                    setExtras({});
                    setTimeout(onFieldBlur, 0);
                  }}
                  className={cn(fieldClass, "mt-2")}
                >
                  {solutions
                    .filter((s) => pillarForService(s.id)?.id === form.pillarId)
                    .map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">الميزانية التقريبية</span>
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

              {/* حقول تتكيّف مع نوع الخدمة */}
              {extraFields.map((f) => (
                <label key={f.id} className="block">
                  <span className="text-sm font-semibold text-navy">{f.label}</span>
                  <select
                    value={extras[f.id] ?? ""}
                    onChange={(e) => setExtras((x) => ({ ...x, [f.id]: e.target.value }))}
                    className={cn(fieldClass, "mt-2")}
                  >
                    <option value="">اختر</option>
                    {f.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </label>
              ))}

              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-navy">تفاصيل الطلب</span>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => set("message", e.target.value)}
                  onBlur={onFieldBlur}
                  placeholder="اكتب باختصار ما تحتاجه ومتى ترغب بالبدء"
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
              {sending ? "جارٍ الإرسال..." : "إرسال الطلب مع نتيجة المقياس"}
            </button>
            <a
              href={`https://wa.me/${contact.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-hairline px-7 py-3.5 text-center text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
            >
              أو تواصل عبر واتساب
            </a>
          </div>

          {sent && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-hairline bg-sky p-4 text-sm text-navy"
            >
              تم استلام طلبك بنجاح، سيتواصل معك فريق AMA BUSINESS SOLUTIONS خلال يوم عمل.
            </motion.p>
          )}
        </form>
      </div>
    </section>
  );
}
