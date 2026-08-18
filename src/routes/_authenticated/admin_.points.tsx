import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";

/**
 * سجل النقاط الشامل — يراه فقط من يملك points.read_all (المدير/المحاسب).
 * سجل قراءة بحت: لا كتابة من هنا؛ كل حركة تمر عبر admin_award_referral_points
 * أو admin_reverse_points، وهما محميتان في قاعدة البيانات بصلاحية points.manage.
 */

const title = "سجل النقاط | AMA BUSINESS SOLUTIONS";

export const Route = createFileRoute("/_authenticated/admin_/points")({
  head: () => ({ meta: [{ title }, { name: "robots", content: "noindex" }] }),
  component: PointsLedgerPage,
});

type LedgerRow = {
  id: string;
  user_id: string;
  request_id: string | null;
  points: number;
  reason: string;
  reverses_id: string | null;
  superseded: boolean;
  created_at: string;
};
type RequestRef = { id: string; name: string; service: string };
type Person = { user_id: string; display_name: string };

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("ar-SA")} — ${d.toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

function PointsLedgerPage() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  const canReadAll = permissions.has(PERMISSIONS.pointsReadAll);
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [people, setPeople] = useState<Record<string, string>>({});
  const [requests, setRequests] = useState<Record<string, RequestRef>>({});
  const [loading, setLoading] = useState(true);
  const [userFilter, setUserFilter] = useState("all");

  useEffect(() => {
    if (!canReadAll) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      const [ledger, staff] = await Promise.all([
        supabase
          .from("points_ledger")
          .select("id, user_id, request_id, points, reason, reverses_id, superseded, created_at")
          .order("created_at", { ascending: false }),
        supabase.rpc("admin_list_users"),
      ]);
      if (ledger.error) toast.error("تعذّر تحميل سجل النقاط: " + ledger.error.message);
      const ledgerRows = (ledger.data ?? []) as LedgerRow[];
      setRows(ledgerRows);
      setPeople(
        Object.fromEntries(
          ((staff.data ?? []) as Person[]).map((u) => [u.user_id, u.display_name]),
        ),
      );

      const requestIds = [
        ...new Set(ledgerRows.map((r) => r.request_id).filter(Boolean)),
      ] as string[];
      if (requestIds.length > 0) {
        const { data } = await supabase
          .from("service_requests")
          .select("id, name, service")
          .in("id", requestIds);
        setRequests(Object.fromEntries((data ?? []).map((r) => [r.id, r as RequestRef])));
      }
      setLoading(false);
    })();
  }, [canReadAll]);

  const staffOptions = useMemo(
    () =>
      [...new Set(rows.map((r) => r.user_id))].map((id) => ({
        id,
        name: people[id] ?? id.slice(0, 8),
      })),
    [rows, people],
  );

  const filtered = useMemo(
    () => (userFilter === "all" ? rows : rows.filter((r) => r.user_id === userFilter)),
    [rows, userFilter],
  );

  const totalActive = useMemo(
    () => filtered.filter((r) => !r.superseded).reduce((sum, r) => sum + Number(r.points), 0),
    [filtered],
  );

  if (!canReadAll) {
    return (
      <AdminShell
        title="سجل النقاط"
        description="هذه الصفحة متاحة لمن يملك صلاحية عرض نقاط الجميع."
      >
        <p className="rounded-2xl border border-hairline bg-background p-6 text-sm text-muted-foreground">
          لا تملك صلاحية الوصول إلى سجل النقاط الشامل. راجع «إحالاتي ونقاطي» لعرض نقاطك الخاصة.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="سجل النقاط"
      description="السجل الكامل لحركات نقاط الإحالة عبر كل المستخدمين — للقراءة فقط."
    >
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className={cn(field, "w-auto")}
        >
          <option value="all">كل المستخدمين</option>
          {staffOptions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <span className="rounded-full bg-sky px-4 py-2 text-sm font-bold text-primary">
          الإجمالي الفعّال: {totalActive.toLocaleString("ar-SA")}
        </span>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا توجد حركات نقاط مطابقة.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-hairline bg-background shadow-soft">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-hairline text-start text-xs font-bold text-muted-foreground">
                <th className="p-3">التاريخ</th>
                <th className="p-3">المستخدم</th>
                <th className="p-3">الطلب</th>
                <th className="p-3">السبب</th>
                <th className="p-3">النقاط</th>
                <th className="p-3">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const req = r.request_id ? requests[r.request_id] : null;
                return (
                  <tr key={r.id} className="border-b border-hairline last:border-0">
                    <td className="p-3 text-xs text-muted-foreground">
                      {formatDateTime(r.created_at)}
                    </td>
                    <td className="p-3 font-semibold text-navy">
                      {people[r.user_id] ?? r.user_id.slice(0, 8)}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {req ? `${req.name} · ${req.service}` : "—"}
                    </td>
                    <td className="p-3 text-navy/85">{r.reason}</td>
                    <td className="p-3">
                      <span
                        className={cn(
                          "font-bold tabular-nums",
                          Number(r.points) < 0 ? "text-destructive" : "text-growth",
                        )}
                      >
                        {Number(r.points) > 0 ? "+" : ""}
                        {Number(r.points).toLocaleString("ar-SA")}
                      </span>
                    </td>
                    <td className="p-3 text-xs">
                      {r.reverses_id ? (
                        <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-semibold text-destructive">
                          حركة عكسية
                        </span>
                      ) : r.superseded ? (
                        <span className="rounded-full bg-mist px-2 py-0.5 font-semibold text-muted-foreground">
                          مُعاد عكسها
                        </span>
                      ) : (
                        <span className="rounded-full bg-growth/10 px-2 py-0.5 font-semibold text-growth">
                          فعّالة
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}
