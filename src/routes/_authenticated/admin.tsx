import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { leadStatuses, leadStatusLabel } from "@/data/lead-status";
import { actionTypeLabel, type RequestAction } from "@/data/request-actions";
import { PERMISSIONS } from "@/lib/permissions";

const title = "لوحة التحكم | AMA BUSINESS SOLUTIONS";
const description = "لوحة تحكم موقع AMA BUSINESS SOLUTIONS.";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminHome,
});

type RequestRow = {
  id: string;
  name: string;
  service: string;
  status: string;
  source: string;
  created_at: string;
};

type ProjectRow = {
  id: string;
  title: string;
  category: string;
  published: boolean;
  created_at: string;
};

type ActionRow = RequestAction & { service_requests: { name: string } | null };

const IN_PROGRESS = ["contacted", "following_up", "qualified", "customer"];
const COMPLETED = ["completed", "closed"];
const CUSTOMER = ["customer", "completed"];

const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("ar-SA")} — ${d.toLocaleTimeString("ar-SA", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

const card = "rounded-2xl border border-hairline bg-background p-5";

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className={card}>
      <span className="block text-sm text-muted-foreground">{label}</span>
      <span className="mt-1 block text-2xl font-bold text-navy">{value}</span>
    </div>
  );
}

function AdminHome() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  // "إجمالي طلبات الخدمات" وما يتفرّع منها أرقام على مستوى المنشأة كلها، لا
  // معنى لعرضها لمن يرى عبر RLS نطاقه الخاص فقط (كالمسوّق) — تظهر له عندها
  // كأنها إجمالي عام بينما هي إحالاته هو فقط. تُعرض فقط لمن يملك
  // requests.read_all، وتُخفى تمامًا لغيره بدل تضليله برقم جزئي بتسمية كلية.
  const canReadRequests = permissions.has(PERMISSIONS.requestsReadAll);
  // "بانتظار المراجعة" يقود إلى /admin/review، وتلك الصفحة محجوبة بصلاحية
  // requests.approve وحدها (المدير فقط حاليًا). عرض الرابط لمن لا يملكها
  // يوصله دائمًا إلى شاشة "لا تملك صلاحية الوصول".
  const canApprove = permissions.has(PERMISSIONS.requestsApprove);

  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [servicesCount, setServicesCount] = useState(0);
  const [testimonialsCount, setTestimonialsCount] = useState(0);
  const [actions, setActions] = useState<ActionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [r, p, s, t, a] = await Promise.all([
        canReadRequests
          ? supabase
              .from("service_requests")
              .select("id, name, service, status, source, created_at")
              .order("created_at", { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        supabase
          .from("projects")
          .select("id, title, category, published, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("services").select("id", { count: "exact", head: true }),
        supabase.from("testimonials").select("id", { count: "exact", head: true }),
        canReadRequests
          ? supabase
              .from("service_request_actions")
              .select(
                "id, request_id, action_type, description, performed_by, performed_by_name, created_at, service_requests(name)",
              )
              .order("created_at", { ascending: false })
              .limit(12)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (cancelled) return;
      const err = r.error ?? p.error ?? s.error ?? t.error ?? a.error;
      if (err) setError("تعذّر تحميل بيانات اللوحة: " + err.message);
      setRequests((r.data ?? []) as RequestRow[]);
      setProjects((p.data ?? []) as ProjectRow[]);
      setServicesCount(s.count ?? 0);
      setTestimonialsCount(t.count ?? 0);
      setActions((a.data ?? []) as unknown as ActionRow[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [canReadRequests]);

  const stats = useMemo(() => {
    const byStatus = new Map<string, number>();
    const bySource = new Map<string, number>();
    for (const r of requests) {
      byStatus.set(r.status, (byStatus.get(r.status) ?? 0) + 1);
      bySource.set(r.source, (bySource.get(r.source) ?? 0) + 1);
    }
    return {
      total: requests.length,
      isNew: requests.filter((r) => r.status === "new").length,
      inProgress: requests.filter((r) => IN_PROGRESS.includes(r.status)).length,
      completed: requests.filter((r) => COMPLETED.includes(r.status)).length,
      customers: requests.filter((r) => CUSTOMER.includes(r.status)).length,
      byStatus,
      bySource: [...bySource.entries()].sort((a, b) => b[1] - a[1]),
    };
  }, [requests]);

  return (
    <AdminShell title="لوحة التحكم" description="نظرة تنفيذية سريعة على أداء الموقع والطلبات.">
      {error && (
        <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {loading ? (
        <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : (
        <div className="flex flex-col gap-8">
          {!canReadRequests && permissions.has(PERMISSIONS.referralsOwn) && (
            <Link
              to="/admin/referrals"
              className="flex items-center gap-4 rounded-2xl border border-primary/25 bg-sky/50 p-5 transition-colors hover:bg-sky focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-navy">إحالاتي ونقاطي</span>
                <span className="block text-sm text-navy/70">
                  تابع رابط الإحالة الخاص بك، والعملاء الذين وصلوا عن طريقه، ورصيد نقاطك من هنا.
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-primary">فتح ←</span>
            </Link>
          )}
          {canApprove && stats.isNew > 0 && (
            <Link
              to="/admin/review"
              className="flex items-center gap-4 rounded-2xl border border-primary/25 bg-sky/50 p-5 transition-colors hover:bg-sky focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden
                >
                  <path
                    d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-navy">طلبات بانتظار المراجعة</span>
                <span className="block text-sm text-navy/70">
                  {stats.isNew} طلب جديد — راجع البيانات ثم اعتمد أو ارفض قبل إضافتها إلى العملاء.
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-primary">مراجعة ←</span>
            </Link>
          )}
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {canReadRequests && (
              <>
                <Kpi label="إجمالي طلبات الخدمات" value={stats.total} />
                <Kpi label="الطلبات الجديدة" value={stats.isNew} />
                <Kpi label="الطلبات قيد المعالجة" value={stats.inProgress} />
                <Kpi label="الطلبات المكتملة" value={stats.completed} />
                <Kpi label="إجمالي العملاء" value={stats.customers} />
              </>
            )}
            <Kpi label="إجمالي الخدمات" value={servicesCount} />
            <Kpi label="إجمالي الأعمال" value={projects.length} />
            <Kpi label="إجمالي آراء العملاء" value={testimonialsCount} />
          </section>

          {canReadRequests && (
            <section className="grid gap-4 lg:grid-cols-2">
              <div className={card}>
                <h2 className="text-base font-bold text-navy">توزيع طلبات الخدمات حسب الحالة</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {leadStatuses
                    .filter((s) => (stats.byStatus.get(s.value) ?? 0) > 0)
                    .map((s) => (
                      <li key={s.value} className="flex items-center justify-between text-sm">
                        <span className="text-navy/75">{s.label}</span>
                        <span className="font-bold text-navy">{stats.byStatus.get(s.value)}</span>
                      </li>
                    ))}
                  {stats.total === 0 && (
                    <li className="text-sm text-muted-foreground">لا توجد طلبات بعد</li>
                  )}
                </ul>
              </div>

              <div className={card}>
                <h2 className="text-base font-bold text-navy">توزيع الطلبات حسب المصدر</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {stats.bySource.map(([src, count]) => (
                    <li key={src} className="flex items-center justify-between text-sm">
                      <span className="text-navy/75">{src}</span>
                      <span className="font-bold text-navy">{count}</span>
                    </li>
                  ))}
                  {stats.bySource.length === 0 && (
                    <li className="text-sm text-muted-foreground">لا توجد بيانات</li>
                  )}
                </ul>
              </div>

              <div className={card}>
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">أحدث طلبات الخدمات</h2>
                  <Link to="/admin/requests" className="text-sm font-semibold text-primary">
                    عرض الكل
                  </Link>
                </div>
                <ul className="mt-3 flex flex-col divide-y divide-hairline">
                  {requests.slice(0, 5).map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-navy">{r.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {r.service} · {formatDateTime(r.created_at)}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-xs font-semibold text-navy/75">
                        {leadStatusLabel(r.status)}
                      </span>
                    </li>
                  ))}
                  {requests.length === 0 && (
                    <li className="py-2 text-sm text-muted-foreground">لا توجد طلبات</li>
                  )}
                </ul>
              </div>
            </section>
          )}

          <section className="grid gap-4 lg:grid-cols-2">
            <div className={card}>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-navy">أحدث الأعمال</h2>
                <Link to="/admin/projects" className="text-sm font-semibold text-primary">
                  عرض الكل
                </Link>
              </div>
              <ul className="mt-3 flex flex-col divide-y divide-hairline">
                {projects.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy">{p.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {p.category}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-navy/60">
                      {p.published ? "منشور" : "مخفي"}
                    </span>
                  </li>
                ))}
                {projects.length === 0 && (
                  <li className="py-2 text-sm text-muted-foreground">لا توجد أعمال</li>
                )}
              </ul>
            </div>
          </section>

          {canReadRequests && (
            <section>
              <h2 className="text-lg font-bold text-navy">سجل النشاط والأحداث</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                الإجراءات المسجّلة على طلبات الخدمات (المصدر الوحيد المتاح حاليًا للنشاط).
              </p>
              <div className="mt-3 overflow-x-auto rounded-2xl border border-hairline bg-background">
                <table className="w-full min-w-[720px] text-right text-sm">
                  <thead className="bg-mist text-xs text-navy/60">
                    <tr>
                      <th className="p-3 font-semibold">المستخدم</th>
                      <th className="p-3 font-semibold">العملية</th>
                      <th className="p-3 font-semibold">القسم/العنصر</th>
                      <th className="p-3 font-semibold">وصف مختصر</th>
                      <th className="p-3 font-semibold">التاريخ والوقت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {actions.map((a) => (
                      <tr key={a.id}>
                        <td className="p-3 font-semibold text-navy">
                          {a.performed_by_name ?? "مستخدم"}
                        </td>
                        <td className="p-3 text-primary">{actionTypeLabel(a.action_type)}</td>
                        <td className="p-3 text-navy/75">
                          طلبات الخدمات · {a.service_requests?.name ?? "طلب"}
                        </td>
                        <td className="max-w-[280px] truncate p-3 text-navy/70">
                          {a.description ?? "—"}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">
                          {formatDateTime(a.created_at)}
                        </td>
                      </tr>
                    ))}
                    {actions.length === 0 && (
                      <tr>
                        <td className="p-4 text-sm text-muted-foreground" colSpan={5}>
                          لا توجد إجراءات مسجلة حتى الآن
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </AdminShell>
  );
}
