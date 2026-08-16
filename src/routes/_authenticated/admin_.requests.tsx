import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { ReasonDialog } from "@/components/masar/reason-dialog";
import { leadStatuses, leadStatusLabel, isIncomplete } from "@/data/lead-status";
import { situationById } from "@/data/journey";
import { actionTypes, actionTypeLabel, type RequestAction } from "@/data/request-actions";
import { isCurrentUserAdmin, notifyPendingChanged } from "@/lib/admin-review";
import { cn } from "@/lib/utils";

const title = "طلبات الخدمة | شركة العماج AMA";
const description =
  "إدارة طلبات الخدمة الواردة من موقع شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";

export const Route = createFileRoute("/_authenticated/admin_/requests")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RequestsPage,
});

type ServiceRequest = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  service: string;
  stage: string | null;
  budget: string | null;
  message: string | null;
  status: string;
  created_at: string;
  situation: string | null;
  current_step: string | null;
  last_activity_at: string;
  source: string;
};

const SELECT =
  "id, name, phone, email, company, service, stage, budget, message, status, created_at, situation, current_step, last_activity_at, source";

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("ar-SA")} — ${d.toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

/** سجل الإجراءات — خط زمني تحريري، الأحدث أولًا. */
function ActionTimeline({ actions }: { actions: RequestAction[] }) {
  if (actions.length === 0) {
    return <p className="text-sm text-muted-foreground">لا توجد إجراءات مسجلة حتى الآن</p>;
  }
  return (
    <ol className="flex flex-col">
      {actions.map((a) => (
        <li
          key={a.id}
          className="border-s-2 border-hairline pb-5 ps-4 last:pb-0 [&:first-child]:border-s-primary"
        >
          <p className="text-xs text-muted-foreground">{formatDateTime(a.created_at)}</p>
          <p className="mt-1 text-sm font-bold text-navy">
            {a.performed_by_name ?? "مستخدم"}
            <span className="mx-2 font-normal text-muted-foreground">·</span>
            <span className="font-semibold text-primary">{actionTypeLabel(a.action_type)}</span>
          </p>
          {a.description && (
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-navy/75">
              {a.description}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

function RequestsPage() {
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // سجل الإجراءات لكل طلب مفتوح + نموذج "اتخاذ إجراء"
  const [actions, setActions] = useState<Record<string, RequestAction[]>>({});
  const [actionOpen, setActionOpen] = useState<string | null>(null);
  const [actionType, setActionType] = useState<string>(actionTypes[0].value);
  const [actionDesc, setActionDesc] = useState("");
  const [savingAction, setSavingAction] = useState(false);

  // حذف نهائي (Admin فقط) عبر admin_delete_service_request(_id, _reason)
  const [deleteTarget, setDeleteTarget] = useState<ServiceRequest | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("service_requests")
      .select(SELECT)
      .order("created_at", { ascending: false });
    if (error) setMsg("تعذّر تحميل الطلبات: " + error.message);
    setItems((data ?? []) as ServiceRequest[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    isCurrentUserAdmin().then(setIsAdmin);
  }, []);

  async function deleteRequest(reason: string) {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.rpc("admin_delete_service_request", {
      _id: deleteTarget.id,
      _reason: reason,
    });
    setDeleting(false);
    if (error) {
      toast.error("تعذّر حذف الطلب: " + error.message);
      return;
    }
    toast.success(`تم حذف بيانات «${deleteTarget.name}» نهائيًا.`);
    setItems((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    if (expanded === deleteTarget.id) setExpanded(null);
    setDeleteTarget(null);
    notifyPendingChanged();
  }

  const loadActions = useCallback(async (requestId: string) => {
    const { data, error } = await supabase
      .from("service_request_actions")
      .select(
        "id, request_id, action_type, description, performed_by, performed_by_name, created_at",
      )
      .eq("request_id", requestId)
      .order("created_at", { ascending: false });
    if (error) return;
    setActions((prev) => ({ ...prev, [requestId]: (data ?? []) as RequestAction[] }));
  }, []);

  function toggleExpand(id: string) {
    const next = expanded === id ? null : id;
    setExpanded(next);
    setActionOpen(null);
    if (next && !actions[next]) void loadActions(next);
  }

  async function updateStatus(id: string, status: string) {
    const { error } = await supabase.from("service_requests").update({ status }).eq("id", id);
    if (error) return setMsg("تعذّر تحديث الحالة: " + error.message);
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  async function submitAction(requestId: string) {
    setSavingAction(true);
    setMsg(null);

    // هوية المنفّذ تُؤخذ من الجلسة الحالية فقط — لا يمكن للواجهة انتحال مستخدم آخر،
    // وسياسة RLS تفرض performed_by = auth.uid() على مستوى قاعدة البيانات.
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) {
      setSavingAction(false);
      return setMsg("انتهت الجلسة، أعد تسجيل الدخول.");
    }
    const meta = user.user_metadata as Record<string, unknown> | null;
    const displayName =
      (typeof meta?.["full_name"] === "string" && meta["full_name"]) ||
      (typeof meta?.["name"] === "string" && meta["name"]) ||
      user.email?.split("@")[0] ||
      "مستخدم";

    const { error } = await supabase.from("service_request_actions").insert({
      request_id: requestId,
      action_type: actionType,
      description: actionDesc.trim() || null,
      performed_by: user.id,
      performed_by_name: displayName,
    });
    setSavingAction(false);
    if (error) return setMsg("تعذّر تسجيل الإجراء: " + error.message);

    setActionOpen(null);
    setActionDesc("");
    setActionType(actionTypes[0].value);
    setMsg("تم تسجيل الإجراء.");
    await loadActions(requestId);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      const matchesStatus = statusFilter === "all" || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        (r.company ?? "").toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [items, search, statusFilter]);

  return (
    <AdminShell
      title="طلبات الخدمات"
      description="الطلبات الواردة من نموذج طلب الخدمة في الموقع، الأحدث أولًا."
    >
      {msg && (
        <p className="mb-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
          {msg}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="بحث بالاسم أو الجوال أو البريد أو المنشأة"
          className={cn(field, "max-w-sm")}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={cn(field, "w-auto")}
        >
          <option value="all">كل الحالات</option>
          {leadStatuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-6 text-sm font-semibold text-muted-foreground">
        {filtered.length} من {items.length} طلب
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا توجد طلبات مطابقة.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((r) => (
            <li
              key={r.id}
              className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-40 flex-1">
                  <p className="font-bold text-navy">
                    {r.name}
                    {isIncomplete(r.status) && (
                      <span className="mr-2 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                        غير مكتمل
                      </span>
                    )}
                    {r.company && (
                      <span className="mr-2 text-xs font-normal text-muted-foreground">
                        {r.company}
                      </span>
                    )}
                  </p>
                  <p dir="ltr" className="text-xs text-muted-foreground">
                    {r.phone}
                    {r.email ? ` · ${r.email}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
                  {r.service}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleDateString("ar-SA")}
                </span>
                <select
                  value={r.status}
                  onChange={(e) => updateStatus(r.id, e.target.value)}
                  className="rounded-full border border-hairline bg-background px-3 py-1.5 text-xs font-semibold text-navy"
                >
                  {leadStatuses.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => toggleExpand(r.id)}
                  className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
                >
                  {expanded === r.id ? "إخفاء" : "التفاصيل والإجراءات"}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(r)}
                    className="rounded-full border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/5"
                  >
                    حذف
                  </button>
                )}
              </div>

              {expanded === r.id && (
                <div className="mt-4 grid gap-6 border-t border-hairline pt-4 lg:grid-cols-2">
                  <div className="grid gap-2 text-sm text-navy/85">
                    {r.stage && (
                      <p>
                        <span className="font-semibold">المرحلة: </span>
                        {r.stage}
                      </p>
                    )}
                    {r.budget && (
                      <p>
                        <span className="font-semibold">الميزانية: </span>
                        {r.budget}
                      </p>
                    )}
                    {r.message && (
                      <p className="whitespace-pre-line">
                        <span className="font-semibold">التفاصيل: </span>
                        {r.message}
                      </p>
                    )}
                    {r.situation && (
                      <p>
                        <span className="font-semibold">احتياج العميل: </span>
                        {situationById(r.situation)?.label ?? r.situation}
                      </p>
                    )}
                    {isIncomplete(r.status) && r.current_step && (
                      <p>
                        <span className="font-semibold">المرحلة التي وصل إليها: </span>
                        {r.current_step}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      الحالة الحالية: {leadStatusLabel(r.status)} · المصدر: {r.source}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      أنشئ: {new Date(r.created_at).toLocaleDateString("ar-SA")} · آخر نشاط:{" "}
                      {formatDateTime(r.last_activity_at)}
                    </p>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-bold text-navy">سجل الإجراءات</h3>
                      <button
                        type="button"
                        onClick={() => setActionOpen(actionOpen === r.id ? null : r.id)}
                        className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-secondary"
                      >
                        {actionOpen === r.id ? "إلغاء" : "اتخاذ إجراء"}
                      </button>
                    </div>

                    {actionOpen === r.id && (
                      <div className="mt-4 rounded-2xl border border-hairline bg-mist p-4">
                        <label className="block text-xs font-semibold text-navy">
                          نوع الإجراء
                          <select
                            value={actionType}
                            onChange={(e) => setActionType(e.target.value)}
                            className={cn(field, "mt-1.5 font-normal")}
                          >
                            {actionTypes.map((a) => (
                              <option key={a.value} value={a.value}>
                                {a.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="mt-3 block text-xs font-semibold text-navy">
                          التفاصيل (اختياري)
                          <textarea
                            rows={3}
                            value={actionDesc}
                            onChange={(e) => setActionDesc(e.target.value)}
                            placeholder="مثال: تم التواصل مع العميل وشرح الخدمات المتاحة وتحديد موعد للمتابعة."
                            className={cn(field, "mt-1.5 resize-none font-normal")}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => submitAction(r.id)}
                          disabled={savingAction}
                          className="mt-4 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                        >
                          {savingAction ? "جارٍ الحفظ…" : "تسجيل الإجراء"}
                        </button>
                      </div>
                    )}

                    <div className="mt-4">
                      <ActionTimeline actions={actions[r.id] ?? []} />
                    </div>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <ReasonDialog
        open={deleteTarget !== null}
        title="حذف بيانات هذا الطلب نهائيًا"
        description={`لا يمكن التراجع عن حذف بيانات «${deleteTarget?.name ?? ""}». تُحفظ بيانات الطلب في سجل الإجراءات قبل الحذف.`}
        confirmLabel="تأكيد الحذف"
        destructive
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteRequest}
      />
    </AdminShell>
  );
}
