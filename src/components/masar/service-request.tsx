import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { forwardLeadToSheet } from "@/lib/leads.functions";
import {
  serviceOptions,
  budgetOptions,
  projectStages,
  contact,
  assessmentQuestions,
  serviceExtraFields,
} from "@/data/site";
import { SectionHeader } from "./section";
import { cn } from "@/lib/utils";

type FormState = {
  name: string;
  phone: string;
  email: string;
  company: string;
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
  service: serviceOptions[0] ?? "",
  stage: projectStages[0]?.title ?? "",
  budget: budgetOptions[0] ?? "",
  message: "",
};

const fieldClass =
  "w-full rounded-2xl border border-hairline bg-background px-4 py-3 text-sm text-navy outline-none transition-colors placeholder:text-muted-foreground focus:border-primary";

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
export function ServiceRequestForm() {
  const [form, setForm] = useState<FormState>(empty);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const total = assessmentQuestions.length;
  const answered = Object.keys(answers).length;
  const extraFields = useMemo(() => serviceExtraFields[form.service] ?? [], [form.service]);
  const recs = useMemo(() => (answered ? recommendationsFrom(answers) : []), [answers, answered]);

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

    const { error } = await supabase.from("service_requests").insert({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      company: form.company.trim() || null,
      service: form.service,
      stage: answers["stage"] || form.stage,
      budget: form.budget,
      message: message || null,
    });
    setSending(false);
    if (error) {
      toast.error("تعذّر إرسال الطلب، حاول مرة أخرى");
      return;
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
        source: "website",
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
              {assessmentQuestions.map((q) => (
                <fieldset key={q.id}>
                  <legend className="text-sm font-bold text-navy">{q.q}</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {q.options.map((o) => (
                      <button
                        key={o}
                        type="button"
                        onClick={() => setAnswers((a) => ({ ...a, [q.id]: o }))}
                        aria-pressed={answers[q.id] === o}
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

            {answered > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-2xl border border-hairline bg-sky p-5"
              >
                <h4 className="text-sm font-bold text-navy">ملخص أولي لأولوياتك</h4>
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
                  placeholder="name@example.com"
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">اسم المنشأة</span>
                <input
                  value={form.company}
                  onChange={(e) => set("company", e.target.value)}
                  placeholder="اسم الشركة أو المشروع"
                  className={cn(fieldClass, "mt-2")}
                />
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-navy">الخدمة المطلوبة</span>
                <select
                  value={form.service}
                  onChange={(e) => {
                    set("service", e.target.value);
                    setExtras({});
                  }}
                  className={cn(fieldClass, "mt-2")}
                >
                  {serviceOptions.map((s) => (
                    <option key={s}>{s}</option>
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
              تم استلام طلبك بنجاح، سيتواصل معك فريق AMA خلال يوم عمل.
            </motion.p>
          )}
        </form>
      </div>
    </section>
  );
}
