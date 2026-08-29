import { useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { AdminShell } from "@/components/masar/admin-shell";
import { COMMUNICATION_EVENTS } from "@/lib/communications/events";
import { BUSINESS_COMMUNICATION_TEMPLATES } from "@/lib/communications/templates";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const title = "مركز التواصل | AMA BUSINESS SOLUTIONS";
const description = "إدارة البريد الإلكتروني وواتساب والرسائل التلقائية وسجل التواصل.";

export const Route = createFileRoute("/_authenticated/admin_/communications")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CommunicationsPage,
});

type SectionKey =
  | "overview"
  | "history"
  | "compose"
  | "templates"
  | "automations"
  | "delivery"
  | "settings";

const sections: { key: SectionKey; label: string }[] = [
  { key: "overview", label: "نظرة عامة" },
  { key: "history", label: "سجل التواصل" },
  { key: "compose", label: "رسالة جديدة" },
  { key: "templates", label: "القوالب" },
  { key: "automations", label: "الرسائل التلقائية" },
  { key: "delivery", label: "سجل التسليم" },
  { key: "settings", label: "الإعدادات" },
];

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function StatusPill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "ok" | "warn" | "neutral" }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
        tone === "ok" && "bg-growth/10 text-growth",
        tone === "warn" && "bg-destructive/10 text-destructive",
        tone === "neutral" && "bg-mist text-navy/70",
      )}
    >
      {children}
    </span>
  );
}

function CommunicationsPage() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  const canRead = permissions.has(PERMISSIONS.communicationsRead);
  const canSend = permissions.has(PERMISSIONS.communicationsSend);
  const canManage = permissions.has(PERMISSIONS.communicationsManage);
  const [section, setSection] = useState<SectionKey>("overview");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");

  const emailTemplates = useMemo(
    () => BUSINESS_COMMUNICATION_TEMPLATES.filter((template) => template.channel === "email"),
    [],
  );

  if (!canRead) {
    return (
      <AdminShell title="مركز التواصل" description="البريد وواتساب والرسائل التلقائية.">
        <p className="rounded-2xl border border-hairline bg-background p-6 text-sm text-muted-foreground">
          لا تملك صلاحية قراءة مركز التواصل. بعد تطبيق ترحيل Phase 1 ستظهر الصلاحيات الجديدة
          للأدوار المصرح لها.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell title="مركز التواصل" description={description}>
      <div className="flex flex-wrap gap-2 border-b border-hairline pb-4">
        {sections.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSection(item.key)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
              section === item.key
                ? "bg-primary text-primary-foreground"
                : "border border-hairline bg-background text-navy hover:border-primary",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {section === "overview" && (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-navy">البريد الإلكتروني</h2>
              <StatusPill tone="ok">الطبقة موجودة</StatusPill>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              يعتمد على Lovable App Email الحالي ويحتفظ بالـ suppression وidempotency والمفتاح على
              الخادم فقط.
            </p>
          </article>
          <article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-navy">WhatsApp</h2>
              <StatusPill tone="warn">غير متصل</StatusPill>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Phase 1 يضيف Adapter آمنًا فقط. لم يتم اختيار أو ربط مزود WhatsApp ولم تُرسل أي رسالة
              فعلية.
            </p>
          </article>
          <article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-bold text-navy">الأتمتة</h2>
              <StatusPill>{COMMUNICATION_EVENTS.length} أحداث</StatusPill>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              الأحداث معرفة مركزيًا لتعمل لاحقًا عبر event → outbox → template → channel → log.
            </p>
          </article>
        </div>
      )}

      {section === "history" && (
        <div className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft">
          <h2 className="font-bold text-navy">سجل التواصل مع العميل</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            البنية تدعم الترتيب الزمني حسب العميل أو الطلب والقناة والمرسل وحالة التسليم. سيبدأ عرض
            البيانات بعد تطبيق SQL اليدوي وربط طبقة القراءة في Phase 2.
          </p>
        </div>
      )}

      {section === "compose" && (
        <div className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-navy">إنشاء رسالة يدوية</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                أساس واجهة الإرسال فقط؛ لا يوجد إرسال client-side ولا أسرار في المتصفح.
              </p>
            </div>
            {!canSend && <StatusPill tone="warn">لا تملك صلاحية الإرسال</StatusPill>}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-navy">
              القناة
              <select
                value={channel}
                onChange={(event) => setChannel(event.target.value as "email" | "whatsapp")}
                className={cn(field, "mt-1.5 font-normal")}
              >
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </label>
            <label className="text-sm font-semibold text-navy">
              العميل / الطلب
              <input
                disabled
                placeholder="سيتم ربط دليل العملاء التشغيلي في Phase 2"
                className={cn(field, "mt-1.5 font-normal disabled:opacity-60")}
              />
            </label>
            {channel === "email" && (
              <label className="text-sm font-semibold text-navy md:col-span-2">
                القالب
                <select className={cn(field, "mt-1.5 font-normal")} defaultValue="">
                  <option value="">بدون قالب</option>
                  {emailTemplates.map((template) => (
                    <option key={template.key} value={template.key}>
                      {template.subject ?? template.key}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {channel === "email" && (
              <label className="text-sm font-semibold text-navy md:col-span-2">
                العنوان
                <input className={cn(field, "mt-1.5 font-normal")} />
              </label>
            )}
            <label className="text-sm font-semibold text-navy md:col-span-2">
              الرسالة
              <textarea rows={5} className={cn(field, "mt-1.5 resize-none font-normal")} />
            </label>
          </div>
          <button
            type="button"
            disabled
            className="mt-5 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {channel === "whatsapp" ? "WhatsApp غير متصل" : "الإرسال يُفعّل في Phase 2"}
          </button>
        </div>
      )}

      {section === "templates" && (
        <div className="mt-6 space-y-3">
          {BUSINESS_COMMUNICATION_TEMPLATES.map((template) => (
            <article
              key={template.key}
              className="rounded-2xl border border-hairline bg-background p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-navy">{template.subject ?? template.key}</h2>
                <StatusPill>{template.channel}</StatusPill>
                <StatusPill>{template.language}</StatusPill>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{template.body}</p>
              <p className="mt-3 text-xs text-navy/50">
                المتغيرات: {template.requiredVariables.join(" · ")}
              </p>
            </article>
          ))}
        </div>
      )}

      {section === "automations" && (
        <div className="mt-6 space-y-3">
          {COMMUNICATION_EVENTS.map((event) => (
            <article
              key={event.key}
              className="rounded-2xl border border-hairline bg-background p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-navy">{event.labelAr}</h2>
                <StatusPill>{event.key}</StatusPill>
                {event.transactional && <StatusPill tone="ok">Transactional</StatusPill>}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{event.description}</p>
              <p className="mt-3 text-xs text-navy/50">
                القنوات الافتراضية: {event.defaultChannels.join(" + ")} · المتغيرات: {" "}
                {event.requiredVariables.join(" · ")}
              </p>
            </article>
          ))}
        </div>
      )}

      {section === "delivery" && (
        <div className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft">
          <h2 className="font-bold text-navy">سجل التسليم</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            حالات المصدر المقترحة: queued / sent / delivered / failed / suppressed /
            provider_not_configured. لا يتم عرض نجاح وهمي لقناة غير مرتبطة.
          </p>
        </div>
      )}

      {section === "settings" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft">
            <h2 className="font-bold text-navy">Email Provider</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Lovable App Email — المفاتيح تبقى Server-only ولا تُعرض في لوحة التحكم.
            </p>
          </article>
          <article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft">
            <h2 className="font-bold text-navy">WhatsApp Provider</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              غير مهيأ. اختيار Meta Cloud API أو BSP مؤجل إلى Phase 2 بعد اعتماد المتطلبات.
            </p>
          </article>
          {!canManage && (
            <p className="md:col-span-2 text-xs text-muted-foreground">
              صلاحية communications.manage مطلوبة لتغيير إعدادات القنوات والأتمتة مستقبلًا.
            </p>
          )}
        </div>
      )}
    </AdminShell>
  );
}
