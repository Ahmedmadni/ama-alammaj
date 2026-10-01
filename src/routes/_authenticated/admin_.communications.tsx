/* eslint-disable prettier/prettier */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { AdminShell } from "@/components/masar/admin-shell";
import { supabase } from "@/integrations/supabase/client";
import {
  loadCommunicationCenterData,
  sendManualCommunicationEmail,
  type CommunicationCenterData,
} from "@/lib/communications/communication-center.functions";
import { COMMUNICATION_EVENTS } from "@/lib/communications/events";
import { resolveManualEmailDraft } from "@/lib/communications/manual-email";
import { BUSINESS_COMMUNICATION_TEMPLATES } from "@/lib/communications/templates";
import {
  loadWhatsAppRuntimeState,
  sendManualCommunicationWhatsApp,
  type WhatsAppRuntimeState,
} from "@/lib/communications/whatsapp.functions";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const title = "مركز التواصل | AMA BUSINESS SOLUTIONS";
const description = "إدارة البريد الإلكتروني وواتساب والرسائل التلقائية وسجل التواصل.";

export const Route = createFileRoute("/_authenticated/admin_/communications")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { name: "robots", content: "noindex" }] }),
  component: CommunicationsPage,
});

type SectionKey = "overview" | "history" | "compose" | "templates" | "automations" | "delivery" | "settings";
const sections: { key: SectionKey; label: string }[] = [
  { key: "overview", label: "نظرة عامة" },
  { key: "history", label: "سجل التواصل" },
  { key: "compose", label: "رسالة جديدة" },
  { key: "templates", label: "القوالب" },
  { key: "automations", label: "الرسائل التلقائية" },
  { key: "delivery", label: "سجل التسليم" },
  { key: "settings", label: "الإعدادات" },
];
const field = "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function StatusPill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "ok" | "warn" | "neutral" }) {
  return <span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-semibold", tone === "ok" && "bg-growth/10 text-growth", tone === "warn" && "bg-destructive/10 text-destructive", tone === "neutral" && "bg-mist text-navy/70")}>{children}</span>;
}

function CommunicationsPage() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  const canRead = permissions.has(PERMISSIONS.communicationsRead);
  const canSend = permissions.has(PERMISSIONS.communicationsSend);
  const canManage = permissions.has(PERMISSIONS.communicationsManage);
  const [section, setSection] = useState<SectionKey>("overview");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [data, setData] = useState<CommunicationCenterData>({ persistenceAvailable: false, targets: [], history: [] });
  const [whatsappRuntime, setWhatsappRuntime] = useState<WhatsAppRuntimeState>({
    providerConfigured: false,
    preferencesAvailable: false,
  });
  const [loading, setLoading] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [templateKey, setTemplateKey] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sendState, setSendState] = useState<"idle" | "sending" | "sent" | "suppressed" | "failed" | "pending">("idle");
  const [sendMessage, setSendMessage] = useState("");
  const [deliveryChannel, setDeliveryChannel] = useState("all");
  const [deliveryStatus, setDeliveryStatus] = useState("all");
  const [deliveryType, setDeliveryType] = useState("all");

  const emailTemplates = useMemo(() => BUSINESS_COMMUNICATION_TEMPLATES.filter((template) => template.channel === "email" && template.enabled), []);
  const selectedTarget = data.targets.find((target) => target.id === requestId);
  const filteredHistory = data.history.filter((item) => (deliveryChannel === "all" || item.channel === deliveryChannel) && (deliveryStatus === "all" || item.status === deliveryStatus) && (deliveryType === "all" || item.message_type === deliveryType));

  async function refresh() {
    if (!canRead) return;
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) return;
      const [loaded, whatsappState] = await Promise.all([
        loadCommunicationCenterData({ data: { accessToken } }),
        loadWhatsAppRuntimeState({ data: { accessToken } }),
      ]);
      setData(loaded);
      setWhatsappRuntime(whatsappState);
    } catch {
      setData({ persistenceAvailable: false, targets: [], history: [] });
      setWhatsappRuntime({ providerConfigured: false, preferencesAvailable: false });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, [canRead]);

  function applyTemplate(nextKey: string) {
    setTemplateKey(nextKey);
    if (!nextKey || !selectedTarget) return;
    try {
      const draft = resolveManualEmailDraft(selectedTarget, nextKey);
      setSubject(draft.subject);
      setBody(draft.body);
    } catch {
      setSubject("");
      setBody("");
    }
  }

  async function submitEmail() {
    if (!selectedTarget || !data.persistenceAvailable || !canSend || channel !== "email") return;
    setSendState("sending");
    setSendMessage("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("unauthenticated");
      const result = await sendManualCommunicationEmail({
        data: {
          accessToken,
          requestId: selectedTarget.id,
          attemptId: crypto.randomUUID(),
          subject,
          body,
          ...(templateKey ? { templateKey } : {}),
        },
      });
      if (result.status === "activation_pending") setSendState("pending");
      else if (result.status === "sent") setSendState("sent");
      else if (result.status === "suppressed") setSendState("suppressed");
      else setSendState("failed");
      setSendMessage(result.persistencePending ? "تم إرسال البريد، لكن سجل التواصل بانتظار تفعيل قاعدة البيانات" : result.message ?? "");
      await refresh();
    } catch {
      setSendState("failed");
      setSendMessage("تعذر إرسال الرسالة. حاول مرة أخرى أو راجع إعدادات الخدمة.");
    }
  }

  async function submitWhatsApp() {
    if (!selectedTarget || !canSend || channel !== "whatsapp" || !body.trim()) return;
    setSendState("sending");
    setSendMessage("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("unauthenticated");
      const result = await sendManualCommunicationWhatsApp({
        data: {
          accessToken,
          requestId: selectedTarget.id,
          attemptId: crypto.randomUUID(),
          body,
        },
      });
      if (result.status === "activation_pending") setSendState("pending");
      else if (result.status === "sent") setSendState("sent");
      else if (result.status === "suppressed") setSendState("suppressed");
      else setSendState("failed");
      setSendMessage(result.message ?? "");
      await refresh();
    } catch {
      setSendState("failed");
      setSendMessage("تعذر إرسال رسالة واتساب. راجع إعدادات القناة أو حالة المزود.");
    }
  }

  if (!canRead) {
    return <AdminShell title="مركز التواصل" description="البريد وواتساب والرسائل التلقائية."><p className="rounded-2xl border border-hairline bg-background p-6 text-sm text-muted-foreground">لا تملك صلاحية قراءة مركز التواصل. تفعيل صلاحيات Communication Center يتطلب تطبيق ترحيل قاعدة البيانات المعلّق.</p></AdminShell>;
  }

  return (
    <AdminShell title="مركز التواصل" description={description}>
      {!data.persistenceAvailable && !loading && <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">تفعيل قاعدة البيانات معلّق. لن يتم إرسال أي بريد قبل تطبيق Migration الخاصة بمركز التواصل لضمان وجود سجل تدقيق لكل رسالة.</div>}
      <div className="flex flex-wrap gap-2 border-b border-hairline pb-4">{sections.map((item) => <button key={item.key} type="button" onClick={() => setSection(item.key)} className={cn("rounded-full px-4 py-2 text-sm font-semibold transition-colors", section === item.key ? "bg-primary text-primary-foreground" : "border border-hairline bg-background text-navy hover:border-primary")}>{item.label}</button>)}</div>

      {section === "overview" && <div className="mt-6 grid gap-4 md:grid-cols-3"><article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft"><div className="flex items-center justify-between gap-3"><h2 className="font-bold text-navy">البريد الإلكتروني</h2><StatusPill tone={data.persistenceAvailable ? "ok" : "warn"}>{data.persistenceAvailable ? "جاهز" : "بانتظار DB"}</StatusPill></div><p className="mt-3 text-sm leading-relaxed text-muted-foreground">الإرسال يتم عبر Server Action آمن ويستخدم Lovable App Email الحالي. لا يتم الإرسال دون سجل تدقيق.</p></article><article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft"><div className="flex items-center justify-between gap-3"><h2 className="font-bold text-navy">WhatsApp</h2><StatusPill tone={whatsappRuntime.providerConfigured && whatsappRuntime.preferencesAvailable ? "ok" : "warn"}>{!whatsappRuntime.providerConfigured ? "بانتظار الإعداد" : !whatsappRuntime.preferencesAvailable ? "بانتظار DB" : "جاهز"}</StatusPill></div><p className="mt-3 text-sm leading-relaxed text-muted-foreground">WhatsApp Cloud adapter + webhook جاهزان برمجيًا. التفعيل النهائي يتطلب إعداد أسرار المزود وتطبيق Migration التفضيلات وحالات التسليم.</p></article><article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft"><div className="flex items-center justify-between gap-3"><h2 className="font-bold text-navy">الأتمتة</h2><StatusPill>{COMMUNICATION_EVENTS.length} أحداث</StatusPill></div><p className="mt-3 text-sm leading-relaxed text-muted-foreground">أحداث دورة الطلب مرتبطة بالبريد تلقائيًا عند توفر قاعدة بيانات التواصل. إنشاء الحساب ما زال غير مرتبط.</p></article></div>}

      {section === "compose" && <div className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-navy">إنشاء رسالة يدوية</h2><p className="mt-1 text-sm text-muted-foreground">المستلم مشتق من الطلب التشغيلي الموثوق ولا يمكن إدخال بريد خارجي حر.</p></div>{!canSend && <StatusPill tone="warn">لا تملك صلاحية الإرسال</StatusPill>}</div><div className="mt-5 grid gap-4 md:grid-cols-2"><label className="text-sm font-semibold text-navy">القناة<select value={channel} onChange={(event) => setChannel(event.target.value as "email" | "whatsapp")} className={cn(field, "mt-1.5 font-normal")}><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select></label><label className="text-sm font-semibold text-navy">العميل / الطلب<select value={requestId} onChange={(event) => { setRequestId(event.target.value); setTemplateKey(""); setSubject(""); setBody(""); }} className={cn(field, "mt-1.5 font-normal")} disabled={!data.persistenceAvailable}><option value="">اختر طلبًا تشغيليًا</option>{data.targets.map((target) => <option key={target.id} value={target.id}>{target.name} — {target.service}</option>)}</select></label>{selectedTarget && <div className="md:col-span-2 rounded-xl bg-mist p-3 text-sm text-navy"><span className="font-semibold">المستلم:</span> <span dir="ltr">{channel === "email" ? selectedTarget.email ?? "لا يوجد بريد" : selectedTarget.phone ?? "لا يوجد رقم جوال"}</span></div>}{channel === "email" && <label className="text-sm font-semibold text-navy md:col-span-2">القالب<select className={cn(field, "mt-1.5 font-normal")} value={templateKey} onChange={(event) => applyTemplate(event.target.value)}><option value="">بدون قالب</option>{emailTemplates.map((template) => <option key={template.key} value={template.key}>{template.subject ?? template.key}</option>)}</select></label>}{channel === "email" && <label className="text-sm font-semibold text-navy md:col-span-2">العنوان<input value={subject} onChange={(event) => setSubject(event.target.value)} className={cn(field, "mt-1.5 font-normal")} maxLength={180} /></label>}<label className="text-sm font-semibold text-navy md:col-span-2">الرسالة<textarea rows={6} value={body} onChange={(event) => setBody(event.target.value)} className={cn(field, "mt-1.5 resize-none font-normal")} maxLength={channel === "whatsapp" ? 4096 : 10000} /></label></div><button type="button" onClick={() => void (channel === "email" ? submitEmail() : submitWhatsApp())} disabled={!canSend || !data.persistenceAvailable || !selectedTarget || !body.trim() || sendState === "sending" || (channel === "email" && !subject.trim()) || (channel === "whatsapp" && (!whatsappRuntime.providerConfigured || !whatsappRuntime.preferencesAvailable))} className="mt-5 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{sendState === "sending" ? "جارٍ الإرسال..." : channel === "email" ? "إرسال البريد" : !whatsappRuntime.providerConfigured ? "إعداد WhatsApp مطلوب" : !whatsappRuntime.preferencesAvailable ? "Migration مطلوبة" : "إرسال واتساب"}</button>{sendState !== "idle" && sendState !== "sending" && <p className={cn("mt-3 text-sm", sendState === "sent" ? "text-growth" : "text-destructive")}>{sendState === "sent" ? channel === "email" ? "تم إرسال البريد بنجاح." : "تم إرسال رسالة واتساب بنجاح." : sendState === "suppressed" ? "المستلم أوقف هذه القناة أو تم حظره من الإرسال." : sendState === "pending" ? "تفعيل قاعدة البيانات مطلوب أولًا." : channel === "email" ? "فشل إرسال البريد." : "فشل إرسال رسالة واتساب."} {sendMessage}</p>}</div>}

      {section === "history" && <div className="mt-6 space-y-3">{!data.persistenceAvailable ? <p className="rounded-3xl border border-hairline bg-background p-6 text-sm text-muted-foreground">سجل التواصل بانتظار تفعيل قاعدة البيانات.</p> : data.history.length === 0 ? <p className="rounded-3xl border border-hairline bg-background p-6 text-sm text-muted-foreground">لا توجد رسائل مسجلة حتى الآن.</p> : data.history.map((item) => <article key={item.id} className="rounded-2xl border border-hairline bg-background p-5"><div className="flex flex-wrap items-center gap-2"><StatusPill>{item.channel}</StatusPill><StatusPill>{item.status}</StatusPill><StatusPill>{item.message_type}</StatusPill>{item.event_key && <StatusPill>{item.event_key}</StatusPill>}<span className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("ar-SA")}</span></div><h2 className="mt-2 font-semibold text-navy">{item.subject ?? "بدون عنوان"}</h2><p dir="ltr" className="mt-1 text-sm text-muted-foreground">{item.recipient}</p>{item.request_id && <p className="mt-1 text-xs text-muted-foreground">الطلب: {item.request_id}</p>}{item.template_key && <p className="mt-1 text-xs text-muted-foreground">القالب: {item.template_key}</p>}</article>)}</div>}

      {section === "delivery" && <div className="mt-6"><div className="mb-4 grid gap-3 sm:grid-cols-3"><select className={field} value={deliveryChannel} onChange={(e) => setDeliveryChannel(e.target.value)}><option value="all">كل القنوات</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select><select className={field} value={deliveryStatus} onChange={(e) => setDeliveryStatus(e.target.value)}><option value="all">كل الحالات</option><option value="sent">sent</option><option value="failed">failed</option><option value="suppressed">suppressed</option><option value="delivered">delivered</option><option value="read">read</option></select><select className={field} value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)}><option value="all">كل الأنواع</option><option value="manual">manual</option><option value="automatic">automatic</option><option value="inbound">inbound</option></select></div>{!data.persistenceAvailable ? <p className="rounded-3xl border border-hairline bg-background p-6 text-sm text-muted-foreground">سجل التسليم بانتظار تفعيل قاعدة البيانات.</p> : <div className="space-y-2">{filteredHistory.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-background p-4 text-sm"><span>{item.subject ?? "بدون عنوان"}</span><div className="flex items-center gap-2"><StatusPill>{item.channel}</StatusPill><StatusPill>{item.status}</StatusPill><StatusPill>{item.message_type}</StatusPill></div></div>)}</div>}</div>}

      {section === "templates" && <div className="mt-6 space-y-3">{BUSINESS_COMMUNICATION_TEMPLATES.map((template) => <article key={template.key} className="rounded-2xl border border-hairline bg-background p-5 shadow-soft"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-navy">{template.subject ?? template.key}</h2><StatusPill>{template.channel}</StatusPill><StatusPill>{template.language}</StatusPill></div><p className="mt-2 text-sm text-muted-foreground">{template.body}</p></article>)}</div>}
      {section === "automations" && <div className="mt-6 space-y-3">{COMMUNICATION_EVENTS.map((event) => { const active = event.key !== "account_created" && data.persistenceAvailable; return <article key={event.key} className="rounded-2xl border border-hairline bg-background p-5 shadow-soft"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-navy">{event.labelAr}</h2><StatusPill>{event.key}</StatusPill><StatusPill tone={active ? "ok" : "warn"}>{event.key === "account_created" ? "غير مرتبط" : data.persistenceAvailable ? "نشط" : "بانتظار DB"}</StatusPill>{event.transactional && <StatusPill tone="ok">Transactional</StatusPill>}</div><p className="mt-2 text-sm text-muted-foreground">{event.description}</p></article>; })}</div>}
      {section === "settings" && <div className="mt-6 grid gap-4 md:grid-cols-2"><article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft"><h2 className="font-bold text-navy">Email Provider</h2><p className="mt-2 text-sm text-muted-foreground">Lovable App Email — Server-only.</p></article><article className="rounded-3xl border border-hairline bg-background p-5 shadow-soft"><h2 className="font-bold text-navy">WhatsApp Provider</h2><p className="mt-2 text-sm text-muted-foreground">{whatsappRuntime.providerConfigured ? "WhatsApp Cloud API configured server-side." : "بانتظار WHATSAPP_ACCESS_TOKEN / PHONE_NUMBER_ID / API_BASE_URL / WEBHOOK secrets."}</p><p className="mt-2 text-xs text-muted-foreground">{whatsappRuntime.preferencesAvailable ? "قواعد opt-out والتفضيلات جاهزة." : "Migration التفضيلات لم تُفعّل بعد."}</p></article>{!canManage && <p className="md:col-span-2 text-xs text-muted-foreground">communications.manage مطلوبة لإدارة الإعدادات مستقبلًا.</p>}</div>}
    </AdminShell>
  );
}
