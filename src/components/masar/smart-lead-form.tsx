import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { supabase } from "@/integrations/supabase/client";
import { getDraftToken } from "@/lib/lead-draft";
import { attachReferralIfAny } from "@/lib/referral";
import { cn } from "@/lib/utils";

/**
 * النموذج المصغّر المشترك — نقطة الدخول الموحّدة لكل مسارات "احتياج العميل"
 * (رحلة الاحتياج، صفحة الخدمة، نهجنا، لماذا AMA). ثلاثة حقول فقط: الاسم
 * والجوال والبريد.
 *
 * يعيد استخدام آلية المسودات القائمة (save_lead_draft) بنفس معرّف الزائر
 * المشترك، فلا يُنشئ جدولًا جديدًا ولا سجلًا مكررًا. من يكتب بياناته ثم
 * يغادر دون إكمال يبقى عميلًا محتملًا غير مكتمل حسب البنية الحالية.
 *
 * السياق (الحالة/الخدمة/المصدر) يُمرَّر داخليًا ولا يُعرض للعميل.
 */
export type SmartLeadContext = {
  /** معرّف الحالة أو السياق الداخلي — لا يظهر للعميل */
  situation?: string | undefined;
  /** الخدمة المرتبطة بهذا السياق كما تُخزَّن في السجل */
  service?: string | undefined;
  /** مصدر العميل المحتمل */
  source: string;
  /** الخطوة التي وصل إليها، لمتابعة الإدارة */
  step?: string | undefined;
};

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** تحقق متسامح: يقبل 05xxxxxxxx و+9665xxxxxxxx وأرقامًا دولية معقولة. */
function phoneValid(raw: string) {
  const v = raw.replace(/[\s()-]/g, "");
  if (!/^\+?\d+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15;
}

function fieldError(key: "name" | "phone" | "email", value: string) {
  const v = value.trim();
  if (key === "name") return v.length < 2 ? "الرجاء كتابة الاسم" : null;
  if (key === "phone") {
    if (!v) return "الرجاء كتابة رقم الجوال";
    return phoneValid(v) ? null : "رقم الجوال غير صحيح";
  }
  if (!v) return "الرجاء كتابة البريد الإلكتروني";
  return emailRe.test(v) ? null : "صيغة البريد الإلكتروني غير صحيحة";
}

const inputBase =
  "w-full rounded-xl border bg-background px-4 py-2.5 text-sm text-navy outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary";

export function SmartLeadForm({
  context,
  ctaLabel = "استكشف الخدمات المقترحة لحالتك",
  intro = "شاركنا بياناتك لنفهم وضعك ونقترح عليك الخدمات المناسبة.",
  onUnlock,
  unlocked = false,
  className,
}: {
  context: SmartLeadContext;
  ctaLabel?: string;
  intro?: string;
  /** تُستدعى بعد حفظ البيانات بنجاح لعرض التوصيات */
  onUnlock: () => void;
  /** هل كُشفت التوصيات بالفعل (يتحكم به الأب) */
  unlocked?: boolean;
  className?: string;
}) {
  const [values, setValues] = useState({ name: "", phone: "", email: "" });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const errors = {
    name: fieldError("name", values.name),
    phone: fieldError("phone", values.phone),
    email: fieldError("email", values.email),
  };
  const allValid = !errors.name && !errors.phone && !errors.email;

  /** حفظ المسودة عند مغادرة الحقل — لا مع كل ضغطة مفتاح. */
  async function persist(step: string) {
    const token = getDraftToken();
    if (!token) return;
    if (!values.name.trim() && !values.phone.trim() && !values.email.trim()) return;
    try {
      await supabase.rpc("save_lead_draft", {
        _token: token,
        _name: values.name.trim(),
        _phone: values.phone.trim(),
        _email: values.email.trim(),
        _company: "",
        _service: context.service ?? "",
        _situation: context.situation ?? "",
        _message: "",
        _source: context.source,
        _step: step,
      });
      await attachReferralIfAny(token);
    } catch {
      // حفظ المسودة مساعد فقط ولا يجوز أن يعطّل تجربة الزائر.
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, phone: true, email: true });
    if (!allValid || saving) return;
    setSaving(true);
    const token = getDraftToken();
    if (token) {
      // يُرقّي المسودة إلى طلب مُرسَل فعليًا (status='new') فيدخل قائمة
      // مراجعة الطلبات — بخلاف الحفظ التلقائي أثناء الكتابة (save_lead_draft)
      // الذي يبقي السجل "incomplete" ولا يُدخله المراجعة إن هجر الزائر النموذج.
      try {
        await supabase.rpc("submit_lead_draft", {
          _token: token,
          _name: values.name.trim(),
          _phone: values.phone.trim(),
          _email: values.email.trim(),
          _company: "",
          _service: context.service ?? "",
          _situation: context.situation ?? "",
          _stage: "",
          _budget: "",
          _message: "",
          _source: context.source,
        });
        await attachReferralIfAny(token);
      } catch {
        // الإرسال الفعلي أهم من الحفظ الصامت؛ التوصيات تُعرض محليًا بغضّ النظر.
      }
    }
    setSaving(false);
    onUnlock();
  }

  const field = (key: "name" | "phone" | "email", label: string, type: string, ph: string) => {
    const err = touched[key] ? errors[key] : null;
    return (
      <div className="min-w-0 flex-1">
        <label htmlFor={`slf-${key}`} className="mb-1.5 block text-xs font-medium text-navy/70">
          {label}
        </label>
        <input
          id={`slf-${key}`}
          type={type}
          inputMode={key === "phone" ? "tel" : undefined}
          dir={key === "name" ? "rtl" : "ltr"}
          value={values[key]}
          placeholder={ph}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `slf-${key}-err` : undefined}
          onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
          onBlur={() => {
            setTouched((t) => ({ ...t, [key]: true }));
            void persist(context.step ?? "lead-typing");
          }}
          className={cn(inputBase, err ? "border-destructive" : "border-hairline")}
        />
        {err && (
          <p id={`slf-${key}-err`} className="mt-1 text-xs text-destructive">
            {err}
          </p>
        )}
      </div>
    );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className={cn(
        "rounded-2xl border border-hairline bg-background/80 p-5 shadow-soft sm:p-6",
        className,
      )}
    >
      <p className="text-sm leading-relaxed text-muted-foreground">{intro}</p>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:gap-3">
        {field("name", "الاسم", "text", "الاسم الكامل")}
        {field("phone", "رقم الجوال", "tel", "05xxxxxxxx")}
        {field("email", "البريد الإلكتروني", "email", "name@example.com")}
      </div>

      <AnimatePresence initial={false}>
        {allValid && !unlocked && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="submit"
              disabled={saving}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : ctaLabel}
              <span aria-hidden>←</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {!allValid && (
        <p className="mt-4 text-xs text-muted-foreground">
          أكمل البيانات الثلاثة لعرض الخدمات المقترحة لحالتك.
        </p>
      )}
    </form>
  );
}
