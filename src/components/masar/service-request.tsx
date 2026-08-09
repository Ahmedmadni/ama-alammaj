import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { serviceOptions, budgetOptions, projectStages, contact } from "@/data/site";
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

/** نموذج طلب الخدمة — يُحفظ في قاعدة البيانات ويصل إلى لوحة التحكم. */
export function ServiceRequestForm() {
  const [form, setForm] = useState<FormState>(empty);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k: keyof FormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error("الاسم ورقم الجوال مطلوبان");
      return;
    }
    setSending(true);
    const { error } = await supabase.from("service_requests").insert({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      company: form.company.trim() || null,
      service: form.service,
      stage: form.stage,
      budget: form.budget,
      message: form.message.trim() || null,
    });
    setSending(false);
    if (error) {
      toast.error("تعذّر إرسال الطلب، حاول مرة أخرى");
      return;
    }
    setSent(true);
    setForm(empty);
    toast.success("تم استلام طلبك، سنتواصل معك قريبًا");
  };

  return (
    <section id="request" className="py-20 lg:py-28">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="ابدأ الآن"
          title="نموذج طلب الخدمة"
          subtitle="أخبرنا عن مشروعك واحتياجك، وسنعود إليك بخطوة واضحة."
        />

        <form
          onSubmit={onSubmit}
          className="mt-10 rounded-3xl border border-hairline bg-background p-6 shadow-soft sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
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
                onChange={(e) => set("service", e.target.value)}
                className={cn(fieldClass, "mt-2")}
              >
                {serviceOptions.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-navy">مرحلة المشروع</span>
              <select
                value={form.stage}
                onChange={(e) => set("stage", e.target.value)}
                className={cn(fieldClass, "mt-2")}
              >
                {projectStages.map((s) => (
                  <option key={s.id}>{s.title}</option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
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

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={sending}
              className="rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary disabled:opacity-50"
            >
              {sending ? "جارٍ الإرسال..." : "إرسال الطلب"}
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
              className="mt-6 rounded-2xl border border-hairline bg-sky p-4 text-sm text-navy"
            >
              تم استلام طلبك بنجاح، سيتواصل معك فريق مسار خلال يوم عمل.
            </motion.p>
          )}
        </form>
      </div>
    </section>
  );
}
