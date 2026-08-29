import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { leadStatusLabel } from "@/data/lead-status";
import { ARCHIVE_STATUSES, isArchivedRequest } from "@/lib/operational-requests";
import { PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const title = "الأرشيف | AMA BUSINESS SOLUTIONS";
const description = "أرشيف الطلبات المنتهية أو المرفوضة داخل لوحة التحكم.";

export const Route = createFileRoute("/_authenticated/admin_/archive")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ArchivePage,
});

type ArchivedRequest = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  service: string;
  status: string;
  source: string;
  created_at: string;
  last_activity_at: string;
  assigned_to: string | null;
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function ArchivePage() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  const canRead = permissions.has(PERMISSIONS.requestsReadAll);
  const [items, setItems] = useState<ArchivedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (!canRead) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void supabase
      .from("service_requests")
      .select(
        "id, name, phone, email, company, service, status, source, created_at, last_activity_at, assigned_to",
      )
      .in("status", [...ARCHIVE_STATUSES])
      .order("last_activity_at", { ascending: false })
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) setError("تعذّر تحميل الأرشيف: " + queryError.message);
        setItems(((data ?? []) as ArchivedRequest[]).filter(isArchivedRequest));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canRead]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((row) => {
      const matchesStatus = statusFilter === "all" || row.status === statusFilter;
      const matchesSearch =
        !q ||
        row.name.toLowerCase().includes(q) ||
        row.phone.toLowerCase().includes(q) ||
        (row.email ?? "").toLowerCase().includes(q) ||
        (row.company ?? "").toLowerCase().includes(q) ||
        row.service.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [items, search, statusFilter]);

  if (!canRead) {
    return (
      <AdminShell title="الأرشيف" description="الطلبات المنتهية أو المرفوضة.">
        <p className="rounded-2xl border border-hairline bg-background p-6 text-sm text-muted-foreground">
          لا تملك صلاحية الوصول إلى الأرشيف.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="الأرشيف"
      description="الطلبات المرفوضة أو المغلقة أو الملغاة أو غير المهتمة، محفوظة للرجوع إليها دون خلطها بالعمل التشغيلي."
    >
      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="بحث بالاسم أو الجوال أو البريد أو الخدمة"
          className={cn(field, "max-w-sm")}
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className={cn(field, "w-auto")}
        >
          <option value="all">كل حالات الأرشيف</option>
          {ARCHIVE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {leadStatusLabel(status)}
            </option>
          ))}
        </select>
      </div>

      <p className="mt-6 text-sm font-semibold text-muted-foreground">
        {filtered.length} من {items.length} سجل
      </p>

      {error && (
        <p className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">جارٍ تحميل الأرشيف…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا توجد سجلات أرشيف مطابقة.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((row) => (
            <li
              key={row.id}
              className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-44 flex-1">
                  <p className="font-bold text-navy">
                    {row.name}
                    {row.company && (
                      <span className="mr-2 text-xs font-normal text-muted-foreground">
                        {row.company}
                      </span>
                    )}
                  </p>
                  <p dir="ltr" className="text-xs text-muted-foreground">
                    {row.phone}
                    {row.email ? ` · ${row.email}` : ""}
                  </p>
                </div>
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy/75">
                  {leadStatusLabel(row.status)}
                </span>
                <span className="rounded-full border border-hairline px-3 py-1 text-xs text-navy/60">
                  {row.service}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-hairline pt-3 text-xs text-muted-foreground">
                <span>المصدر: {row.source}</span>
                <span>أنشئ: {new Date(row.created_at).toLocaleDateString("ar-SA")}</span>
                <span>
                  آخر نشاط: {new Date(row.last_activity_at).toLocaleDateString("ar-SA")}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
