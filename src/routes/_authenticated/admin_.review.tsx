import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { ReasonDialog } from "@/components/masar/reason-dialog";
import { leadStatusLabel } from "@/data/lead-status";
import { situationById } from "@/data/journey";
import { REVIEW_STATUSES, fetchPendingReviewCount, notifyPendingChanged } from "@/lib/admin-review";
import { isActiveReviewRequest } from "@/lib/operational-requests";
import { emitAdminRequestCommunication } from "@/lib/communications/request-automation.functions";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

const title = "مراجعة الطلبات | AMA BUSINESS SOLUTIONS";
const description = "مراجعة الطلبات واعتمادها ثم إسنادها قبل انتقالها إلى التشغيل.";

export const Route = createFileRoute("/_authenticated/admin_/review")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReviewPage,
});

type PendingRequest = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  service: string;
  situation: string | null;
  stage: string | null;
  budget: string | null;
  message: string | null;
  status: string;
  source: string;
  created_at: string;
  assigned_to: string | null;
};

type Assignee = { user_id: string; display_name: string; roles: string[] };

const SELECT =
  "id, name, phone, email, company, service, situation, stage, budget, message, status, source, created_at, assigned_to";

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const PAGE_SIZE = 10;

const formOriginLabel = (r: Pick<PendingRequest, "stage" | "budget">) =>
  r.stage || r.budget ? "طلب خدمة كامل" : "نموذج مبسط";

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("ar-SA")} — ${d.toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

function ReviewPage() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  const { language } = useLanguage();
  const isEn = language === "en";
  const canApprove = permissions.has(PERMISSIONS.requestsApprove);
  const canAssign = permissions.has(PERMISSIONS.requestsAssign);
  const [items, setItems] = useState<PendingRequest[]>([]);
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest" | "name">("newest");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ mode: "reject" | "delete"; row: PendingRequest } | null>(
    null,
  );

  const load = useCallback(async () => {
    setLoading(true);
    const [requests, directory] = await Promise.all([
      supabase
        .from("service_requests")
        .select(SELECT)
        .in("status", [...REVIEW_STATUSES])
        .order("created_at", { ascending: false }),
      canAssign ? supabase.rpc("admin_list_users") : Promise.resolve({ data: [], error: null }),
    ]);
    const { data, error } = requests;
    if (error) toast.error("تعذّر تحميل الطلبات: " + error.message);
    setItems(((data ?? []) as PendingRequest[]).filter(isActiveReviewRequest));
    setAssignees(
      ((directory.data ?? []) as Assignee[]).filter((u) =>
        u.roles.some((role) => ["admin", "manager", "employee", "support"].includes(role)),
      ),
    );
    setLoading(false);
    notifyPendingChanged();
  }, [canAssign]);

  useEffect(() => {
    if (canApprove || canAssign) void load();
    else setLoading(false);
  }, [load, canApprove, canAssign]);

  async function emitCommunication(
    requestId: string,
    eventKey: "request_approved" | "request_assigned",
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

  async function assign(row: PendingRequest, assignee: string) {
    setBusyId(row.id);
    const { error } = await supabase.rpc("admin_assign_request", {
      _id: row.id,
      _assignee: (assignee || null) as unknown as string,
    });
    setBusyId(null);
    if (error) {
      toast.error(isEn ? "Couldn't update the assignee." : "تعذّر تحديث الموظف المسؤول.");
      return;
    }
    const next = {
      ...row,
      status: assignee ? "assigned" : row.status,
      assigned_to: assignee || null,
    };
    setItems((current) =>
      current.map((item) => (item.id === row.id ? next : item)).filter(isActiveReviewRequest),
    );
    toast.success(
      assignee
        ? isEn
          ? "Request assigned and moved to operations."
          : "تم إسناد الطلب ونقله إلى التشغيل."
        : isEn
          ? "Assignee updated."
          : "تم تحديث الموظف المسؤول.",
    );
    if (assignee) void emitCommunication(row.id, "request_assigned");
    void refreshCount();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((r) => {
      const matchesSource = sourceFilter === "all" || r.source === sourceFilter;
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        (r.company ?? "").toLowerCase().includes(q) ||
        r.service.toLowerCase().includes(q);
      return matchesSource && matchesSearch;
    });
    return [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "ar");
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return sort === "oldest" ? diff : -diff;
    });
  }, [items, search, sourceFilter, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const sources = useMemo(() => [...new Set(items.map((r) => r.source))], [items]);

  async function approve(row: PendingRequest) {
    setBusyId(row.id);
    const { error } = await supabase.rpc("admin_approve_service_request", { _id: row.id });
    setBusyId(null);
    if (error) {
      toast.error("تعذّر اعتماد الطلب: " + error.message);
      return;
    }
    toast.success("تم اعتماد الطلب. اختر الموظف المسؤول لإرساله إلى التشغيل.");
    setItems((prev) => prev.map((r) => (r.id === row.id ? { ...r, status: "qualified" } : r)));
    void emitCommunication(row.id, "request_approved");
    void refreshCount();
  }

  async function confirmDialog(reason: string) {
    if (!dialog) return;
    const { mode, row } = dialog;
    setBusyId(row.id);
    const { error } =
      mode === "reject"
        ? await supabase.rpc("admin_reject_service_request", { _id: row.id, _reason: reason })
        : await supabase.rpc("admin_delete_service_request", { _id: row.id, _reason: reason });
    setBusyId(null);
    if (error) {
      toast.error((mode === "reject" ? "تعذّر رفض الطلب: " : "تعذّر حذف الطلب: ") + error.message);
      return;
    }
    toast.success(
      mode === "reject" ? "تم رفض الطلب ونقله إلى الأرشيف." : "تم حذف الطلب وتسجيله في السجل.",
    );
    setDialog(null);
    setItems((prev) => prev.filter((r) => r.id !== row.id));
    void refreshCount();
  }

  async function refreshCount() {
    await fetchPendingReviewCount();
    notifyPendingChanged();
  }

  if (!canApprove && !canAssign) {
    return (
      <AdminShell title="مراجعة الطلبات" description="هذه الصفحة متاحة لمن يملك صلاحية الاعتماد.">
        <p className="rounded-2xl border border-hairline bg-background p-6 text-sm text-muted-foreground">
          لا تملك صلاحية الوصول إلى قائمة مراجعة الطلبات.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="مراجعة الطلبات"
      description="يبقى الطلب هنا حتى يتم اعتماده ثم إسناده لموظف. بعدها فقط ينتقل إلى طلبات الخدمات والعملاء."
    >
      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="بحث بالاسم أو الجوال أو البريد أو الخدمة"
          className={cn(field, "max-w-sm")}
        />
        <select
          value={sourceFilter}
          onChange={(e) => {
            setSourceFilter(e.target.value);
            setPage(1);
          }}
          className={cn(field, "w-auto")}
        >
          <option value="all">كل المصادر</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className={cn(field, "w-auto")}
        >
          <option value="newest">الأحدث أولًا</option>
          <option value="oldest">الأقدم أولًا</option>
          <option value="name">الاسم (أ-ي)</option>
        </select>
      </div>

      <p className="mt-6 text-sm font-semibold text-muted-foreground">
        {filtered.length} طلب بانتظار الاعتماد أو الإسناد
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : visible.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا توجد طلبات بانتظار المراجعة.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((r) => (
            <li
              key={r.id}
              className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-40 flex-1">
                  <p className="font-bold text-navy">
                    {r.name}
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
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy/75">
                  {r.status === "incomplete"
                    ? isEn
                      ? "Incomplete"
                      : "غير مكتمل"
                    : leadStatusLabel(r.status)}
                </span>
                <span className="rounded-full border border-hairline px-3 py-1 text-xs font-semibold text-navy/60">
                  {formOriginLabel(r)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDateTime(r.created_at)}
                </span>
              </div>

              <div className="mt-3 grid gap-1.5 border-t border-hairline pt-3 text-sm text-navy/85">
                <p className="text-xs text-muted-foreground">المصدر: {r.source}</p>
                {r.situation && (
                  <p>
                    <span className="font-semibold">احتياج العميل: </span>
                    {situationById(r.situation)?.label ?? r.situation}
                  </p>
                )}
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
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                {canAssign && r.status === "qualified" && (
                  <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                    {isEn ? "Assignee" : "الموظف المسؤول"}
                    <select
                      value={r.assigned_to ?? ""}
                      disabled={busyId === r.id}
                      onChange={(event) => void assign(r, event.target.value)}
                      className={cn(field, "w-auto min-w-44")}
                    >
                      <option value="">{isEn ? "Choose assignee" : "اختر الموظف"}</option>
                      {assignees.map((assignee) => (
                        <option key={assignee.user_id} value={assignee.user_id}>
                          {assignee.display_name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {canApprove && r.status === "new" && (
                  <>
                    <button
                      type="button"
                      onClick={() => approve(r)}
                      disabled={busyId === r.id}
                      className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary disabled:opacity-60"
                    >
                      {busyId === r.id ? "جارٍ التنفيذ…" : "اعتماد"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDialog({ mode: "reject", row: r })}
                      disabled={busyId === r.id}
                      className="rounded-full border border-hairline px-6 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary disabled:opacity-60"
                    >
                      رفض
                    </button>
                  </>
                )}
                {r.status === "qualified" && (
                  <span className="inline-flex items-center rounded-full bg-sky px-4 py-2 text-xs font-semibold text-primary">
                    معتمد — بانتظار الإسناد
                  </span>
                )}
                {canApprove && (
                  <button
                    type="button"
                    onClick={() => setDialog({ mode: "delete", row: r })}
                    disabled={busyId === r.id}
                    className="rounded-full border border-destructive/40 px-6 py-2 text-sm font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-60"
                  >
                    حذف
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={current === 1}
            className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50"
          >
            السابق
          </button>
          <span className="text-sm text-muted-foreground">
            صفحة {current} من {pageCount}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            disabled={current === pageCount}
            className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50"
          >
            التالي
          </button>
        </div>
      )}

      <ReasonDialog
        open={dialog?.mode === "reject"}
        title="رفض الطلب"
        description="سيُسجَّل السبب في سجل الإجراءات وتتحول حالة الطلب إلى «مرفوض» ويظهر في الأرشيف."
        confirmLabel="تأكيد الرفض"
        busy={busyId !== null}
        onCancel={() => setDialog(null)}
        onConfirm={confirmDialog}
      />
      <ReasonDialog
        open={dialog?.mode === "delete"}
        title="حذف الطلب نهائيًا"
        description="لا يمكن التراجع عن الحذف. تُحفظ بيانات الطلب في سجل الإجراءات قبل الحذف."
        confirmLabel="تأكيد الحذف"
        destructive
        busy={busyId !== null}
        onCancel={() => setDialog(null)}
        onConfirm={confirmDialog}
      />
    </AdminShell>
  );
}
