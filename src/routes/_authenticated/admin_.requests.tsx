import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { ReasonDialog } from "@/components/masar/reason-dialog";
import { leadStatuses, leadStatusLabel, isIncomplete } from "@/data/lead-status";
import { situationById } from "@/data/journey";
import { actionTypes, actionTypeLabel, type RequestAction } from "@/data/request-actions";
import { notifyPendingChanged } from "@/lib/admin-review";
import { isOperationalRequest, OPERATIONAL_STATUSES } from "@/lib/operational-requests";
import { emitAdminRequestCommunication } from "@/lib/communications/request-automation.functions";
import { lifecycleEventForStatus } from "@/lib/communications/request-automation";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const title = "طلبات الخدمة | AMA BUSINESS SOLUTIONS";
const description = "إدارة طلبات الخدمة الواردة من موقع AMA BUSINESS SOLUTIONS.";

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
  assigned_to: string | null;
  referrer_user_id: string | null;
  service_value: number | null;
  value_confirmed_at: string | null;
  value_confirmed_by: string | null;
  situation: string | null;
  current_step: string | null;
  last_activity_at: string;
  source: string;
};

const SELECT =
  "id, name, phone, email, company, service, stage, budget, message, status, created_at, situation, current_step, last_activity_at, source, assigned_to, referrer_user_id, service_value, value_confirmed_at, value_confirmed_by";

/** الحالات التي تحرسها قاعدة البيانات بصلاحية اعتماد؛ لا تُعرض لمن لا يملكها
 * حتى لا يواجه خيارًا سيُرفض دائمًا. الإسناد له عنصر تحكم مستقل أعلاه، فلا
 * يظهر في هذه القائمة العامة مطلقًا. */
const APPROVAL_GATED_STATUSES = new Set(["qualified", "rejected"]);
const ASSIGNMENT_ONLY_STATUS = "assigned";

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

type Assignee = { user_id: string; display_name: string };

function RequestsPage() {
  const { user, permissions } = useRouteContext({ from: "/_authenticated" });
  const canAssign = permissions.has(PERMISSIONS.requestsAssign);
  const canApprove = permissions.has(PERMISSIONS.requestsApprove);
  const canDelete = permissions.has(PERMISSIONS.requestsDelete);
  const canConfirmValue = permissions.has(PERMISSIONS.requestsConfirmValue);
  const canSeeAllPoints = permissions.has(PERMISSIONS.pointsReadAll);
  // من يرى كل الطلبات مقابل المُسنَد إليه فقط: صلاحية الإسناد (requests.assign)
  // يملكها الإدمن دون الموظف، فتصلح بوابةً لـ«يرى الكل». الموظف (يملك
  // read_all دون assign) يُقصر عرضه على الطلبات المُسنَدة إليه.
  const canSeeAllRequests = permissions.has(PERMISSIONS.requestsAssign);
  // قيمة المبيعات تظهر لطاقم الطلبات (read_all) لا للمسوّق (read_own فقط).
  const canViewSalesValue = permissions.has(PERMISSIONS.requestsReadAll);
  // القائمة التي يراها هذا المستخدم فعليًا: تُخفى الحالات التي سترفضها قاعدة
  // البيانات لعدم امتلاكه صلاحية الاعتماد، بدل تركه يواجه خطأً بعد الاختيار.
  const visibleStatuses = useMemo(
    () =>
      leadStatuses.filter(
        (s) =>
          s.value !== ASSIGNMENT_ONLY_STATUS &&
          (canApprove || !APPROVAL_GATED_STATUSES.has(s.value)),
      ),
    [canApprove],
  );
  const [confirmValueOpen, setConfirmValueOpen] = useState<string | null>(null);
  const [confirmValueInput, setConfirmValueInput] = useState("");
  const [confirmingValue, setConfirmingValue] = useState(false);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  // خريطة معرّف → اسم لعرض "المُسنَد إليه"/"مصدر الإحالة" بأسماء بدل UUID.
  // آمنة الجلب دائمًا: admin_list_users تُرجع صفوفًا فقط لمن يملك users.read،
  // وتعود فارغة بصمت لغيره بدل خطأ.
  const [peopleMap, setPeopleMap] = useState<Record<string, string>>({});
  const [requestPoints, setRequestPoints] = useState<
    Record<string, { id: string; points: number; reason: string }[]>
  >({});
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);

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
      .in("status", [...OPERATIONAL_STATUSES])
      .not("assigned_to", "is", null)
      .order("created_at", { ascending: false });
    if (error) setMsg("تعذّر تحميل الطلبات: " + error.message);
    setItems(((data ?? []) as ServiceRequest[]).filter(isOperationalRequest));
    setLoading(false);
  }

  useEffect(() => {
    load();
    // تُستخدم فقط لعرض الأسماء بدل UUID في "المُسنَد إليه"/"مصدر الإحالة"،
    // والفرز إلى قائمة الإسناد الفعلية. تعود فارغة بصمت لمن لا يملك
    // users.read، فاستدعاؤها آمن لكل مستخدم بلا تمييز.
    supabase.rpc("admin_list_users").then(({ data }) => {
      const rows = (data ?? []) as { user_id: string; display_name: string; roles: string[] }[];
      setPeopleMap(Object.fromEntries(rows.map((u) => [u.user_id, u.display_name])));
      setAssignees(
        rows
          .filter((u) =>
            u.roles.some((r) => ["admin", "manager", "employee", "support"].includes(r)),
          )
          .map((u) => ({ user_id: u.user_id, display_name: u.display_name })),
      );
    });
  }, []);

  const personName = (id: string | null) => (id ? (peopleMap[id] ?? id.slice(0, 8)) : null);

  const loadRequestPoints = useCallback(async (requestId: string) => {
    const { data, error } = await supabase
      .from("points_ledger")
      .select("id, points, reason")
      .eq("request_id", requestId)
      .order("created_at", { ascending: true });
    if (error) return;
    setRequestPoints((prev) => ({ ...prev, [requestId]: data ?? [] }));
  }, []);

  async function emitCommunication(
    requestId: string,
    eventKey: "request_assigned" | "request_status_changed" | "request_completed",
  ) {
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) return;
      await emitAdminRequestCommunication({ data: { accessToken, requestId, eventKey } });
    } catch {
      // Communication is best-effort and must never roll back a successful request mutation.
    }
  }

  /** الإسناد يمر عبر دالة قاعدة بيانات تسجّل المُسنِد والوقت وتفرض الصلاحية. */
  async function assignRequest(id: string, assignee: string) {
    const { error } = await supabase.rpc("admin_assign_request", {
      _id: id,
      _assignee: assignee as unknown as string,
    });
    if (error) {
      toast.error("تعذّر الإسناد: " + error.message);
      return;
    }
    toast.success(assignee ? "تم إسناد مهمة التواصل." : "تم إلغاء الإسناد.");
    if (assignee) void emitCommunication(id, "request_assigned");
    await load();
  }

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
    if (next && canSeeAllPoints && !requestPoints[next]) void loadRequestPoints(next);
  }

  /** اعتماد قيمة الخدمة — للمدير فقط؛ هذه القيمة تُحتسب عليها نقاط الإحالة. */
  async function confirmServiceValue(id: string) {
    const value = Number(confirmValueInput);
    if (!Number.isFinite(value) || value < 0) {
      toast.error("أدخل قيمة صحيحة");
      return;
    }
    setConfirmingValue(true);
    const { error } = await supabase.rpc("admin_confirm_service_value", {
      _id: id,
      _value: value,
    });
    setConfirmingValue(false);
    if (error) {
      toast.error("تعذّر اعتماد القيمة: " + error.message);
      return;
    }
    toast.success("تم اعتماد قيمة الخدمة.");
    setConfirmValueOpen(null);
    setConfirmValueInput("");
    await load();
  }

  async function updateStatus(id: string, status: string) {
    const { error } = await supabase.from("service_requests").update({ status }).eq("id", id);
    if (error) return setMsg("تعذّر تحديث الحالة: " + error.message);
    const communicationEvent = lifecycleEventForStatus(status);
    if (communicationEvent) void emitCommunication(id, communicationEvent);
    setItems((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r)).filter(isOperationalRequest),
    );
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
      // الموظف يرى الطلبات المُسنَدة إليه فقط؛ الإدمن (canSeeAllRequests) يرى الكل.
      const matchesScope = canSeeAllRequests || r.assigned_to === user.id;
      const matchesStatus = statusFilter === "all" || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        (r.company ?? "").toLowerCase().includes(q);
      return matchesScope && matchesStatus && matchesSearch;
    });
  }, [items, search, statusFilter, canSeeAllRequests, user.id]);

  // إجمالي قيمة المبيعات المعتمدة عبر ما يراه هذا المستخدم فعليًا (بعد الفلترة).
  const confirmedSalesTotal = useMemo(
    () =>
      filtered.reduce(
        (sum, r) => (r.value_confirmed_at ? sum + Number(r.service_value ?? 0) : sum),
        0,
      ),
    [filtered],
  );

  return (
    <AdminShell
      title="طلبات الخدمات"
      description="الطلبات المعتمدة والمُسنَدة لموظف، الأحدث أولًا."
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
      {canViewSalesValue && (
        <p className="mt-1 text-sm font-semibold text-navy">
          إجمالي قيمة المبيعات المعتمدة: {confirmedSalesTotal.toLocaleString("ar-SA")} ر.س
        </p>
      )}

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
                {!canAssign && r.assigned_to && (
                  <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy/75">
                    مُسنَد: {personName(r.assigned_to)}
                  </span>
                )}
                {canAssign && (
                  <select
                    value={r.assigned_to ?? ""}
                    onChange={(e) => assignRequest(r.id, e.target.value)}
                    aria-label="الموظف المسؤول"
                    className="rounded-full border border-hairline bg-background px-3 py-1.5 text-xs font-semibold text-navy"
                  >
                    <option value="">بلا إسناد</option>
                    {assignees.map((a) => (
                      <option key={a.user_id} value={a.user_id}>
                        {a.display_name}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={r.status}
                  onChange={(e) => updateStatus(r.id, e.target.value)}
                  className="rounded-full border border-hairline bg-background px-3 py-1.5 text-xs font-semibold text-navy"
                >
                  {!visibleStatuses.some((s) => s.value === r.status) && (
                    <option value={r.status}>{leadStatusLabel(r.status)}</option>
                  )}
                  {visibleStatuses.map((s) => (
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
                {canDelete && (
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
                    {r.referrer_user_id && (
                      <p className="text-xs text-muted-foreground">
                        مصدر الإحالة: {personName(r.referrer_user_id)}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      أنشئ: {new Date(r.created_at).toLocaleDateString("ar-SA")} · آخر نشاط:{" "}
                      {formatDateTime(r.last_activity_at)}
                    </p>

                    {(canConfirmValue || (canViewSalesValue && r.value_confirmed_at)) && (
                      <div className="mt-2 rounded-xl border border-hairline bg-mist p-3">
                        <p className="text-xs font-bold text-navy">قيمة الخدمة</p>
                        {r.value_confirmed_at ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            معتمدة: {Number(r.service_value).toLocaleString("ar-SA")} ر.س ·{" "}
                            {formatDateTime(r.value_confirmed_at)}
                            {r.value_confirmed_by && (
                              <span dir="ltr" className="mr-1">
                                ({r.value_confirmed_by.slice(0, 8)})
                              </span>
                            )}
                          </p>
                        ) : canConfirmValue ? (
                          confirmValueOpen === r.id ? (
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={confirmValueInput}
                                onChange={(e) => setConfirmValueInput(e.target.value)}
                                placeholder="القيمة بالريال"
                                className={cn(field, "w-40 py-1.5")}
                              />
                              <button
                                type="button"
                                onClick={() => confirmServiceValue(r.id)}
                                disabled={confirmingValue}
                                className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
                              >
                                {confirmingValue ? "جارٍ…" : "تأكيد الاعتماد"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmValueOpen(null)}
                                className="text-xs font-semibold text-muted-foreground hover:text-navy"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmValueOpen(r.id);
                                setConfirmValueInput("");
                              }}
                              className="mt-1.5 text-xs font-semibold text-primary hover:underline"
                            >
                              اعتماد قيمة الخدمة
                            </button>
                          )
                        ) : (
                          <p className="mt-1 text-xs text-muted-foreground">لم تُعتمد بعد</p>
                        )}
                      </div>
                    )}

                    {canSeeAllPoints && (requestPoints[r.id]?.length ?? 0) > 0 && (
                      <div className="mt-2 rounded-xl border border-hairline bg-mist p-3">
                        <p className="text-xs font-bold text-navy">نقاط الإحالة على هذا الطلب</p>
                        <ul className="mt-1 space-y-0.5">
                          {(requestPoints[r.id] ?? []).map((p) => (
                            <li key={p.id} className="text-xs text-muted-foreground">
                              {p.reason}:{" "}
                              <span
                                className={cn(
                                  "font-bold",
                                  Number(p.points) < 0 ? "text-destructive" : "text-growth",
                                )}
                              >
                                {Number(p.points) > 0 ? "+" : ""}
                                {Number(p.points).toLocaleString("ar-SA")}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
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
