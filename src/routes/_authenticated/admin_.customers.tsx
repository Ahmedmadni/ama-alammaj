import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/masar/navigation";
import { leadStatuses, leadStatusLabel } from "@/data/lead-status";
import { cn } from "@/lib/utils";

const title = "العملاء | AMA";
const description =
  "متابعة العملاء المحتملين الواردين إلى شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";

export const Route = createFileRoute("/_authenticated/admin_/customers")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomersPage,
});

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  service: string;
  message: string | null;
  notes: string | null;
  source: string;
  status: string;
  created_at: string;
};

const SELECT =
  "id, name, phone, email, company, service, message, notes, source, status, created_at";

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function CustomersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("service_requests")
      .select(SELECT)
      .order("created_at", { ascending: false });
    if (err) setError("تعذّر تحميل العملاء: " + err.message);
    setItems((data ?? []) as Customer[]);
    setLoading(false);
  }

  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) return;
      const { data: isAdmin } = await supabase.rpc("has_role", {
        _user_id: uid,
        _role: "admin",
      });
      setAllowed(Boolean(isAdmin));
      await load();
    })();
  }, []);

  async function updateStatus(id: string, status: string) {
    const { error: err } = await supabase.from("service_requests").update({ status }).eq("id", id);
    if (err) return setMsg("تعذّر تحديث الحالة: " + err.message);
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  function startEdit(c: Customer) {
    setExpanded(c.id);
    setNoteDraft(c.notes ?? "");
  }

  async function saveNote(id: string) {
    setSavingNote(true);
    setMsg(null);
    const notes = noteDraft.trim() || null;
    const { error: err } = await supabase.from("service_requests").update({ notes }).eq("id", id);
    setSavingNote(false);
    if (err) return setMsg("تعذّر حفظ الملاحظة: " + err.message);
    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, notes } : r)));
    setMsg("تم حفظ الملاحظة.");
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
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
    <div className="min-h-screen bg-mist">
      <header className="border-b border-hairline bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/admin/requests"
              className="text-sm font-semibold text-navy hover:text-primary"
            >
              طلبات الخدمة
            </Link>
            <Link
              to="/admin/services"
              className="text-sm font-semibold text-navy hover:text-primary"
            >
              الخدمات
            </Link>
            <Link to="/admin" className="text-sm font-semibold text-navy hover:text-primary">
              الأعمال
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
            >
              تسجيل الخروج
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-extrabold text-navy">لوحة التحكم — العملاء</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          متابعة العملاء المحتملين خلال مراحل التواصل، مع ملاحظات داخلية لكل عميل.
        </p>

        {allowed === false && (
          <p className="mt-6 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
            حسابك ليس ضمن المسؤولين بعد، لذلك عرض العملاء وتحديثهم معطّلان. اطلب من مسؤول النظام
            منحك صلاحية admin.
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {msg && (
          <p className="mt-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
            {msg}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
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

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-muted-foreground">
            {filtered.length} من {items.length} عميل
          </h2>
          {loading ? (
            <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
          ) : filtered.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
              لا يوجد عملاء مطابقون بعد.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {filtered.map((c) => (
                <li
                  key={c.id}
                  className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="min-w-40 flex-1">
                      <p className="font-bold text-navy">
                        {c.name}
                        {c.company && (
                          <span className="mr-2 text-xs font-normal text-muted-foreground">
                            {c.company}
                          </span>
                        )}
                      </p>
                      <p dir="ltr" className="text-xs text-muted-foreground">
                        {c.phone}
                        {c.email ? ` · ${c.email}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary">
                      {c.service}
                    </span>
                    <span className="rounded-full border border-hairline px-3 py-1 text-xs text-muted-foreground">
                      {c.source === "website" ? "الموقع" : c.source}
                    </span>
                    <select
                      value={c.status}
                      onChange={(e) => updateStatus(c.id, e.target.value)}
                      disabled={allowed === false}
                      className="rounded-full border border-hairline bg-background px-3 py-1.5 text-xs font-semibold text-navy disabled:opacity-50"
                    >
                      {leadStatuses.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => (expanded === c.id ? setExpanded(null) : startEdit(c))}
                      className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
                    >
                      {expanded === c.id ? "إخفاء" : "التفاصيل"}
                    </button>
                  </div>

                  {expanded === c.id && (
                    <div className="mt-4 grid gap-3 border-t border-hairline pt-4 text-sm text-navy/85">
                      <p className="text-xs text-muted-foreground">
                        الحالة: {leadStatusLabel(c.status)} ·{" "}
                        {new Date(c.created_at).toLocaleDateString("ar-SA")}
                      </p>
                      {c.message && (
                        <p className="whitespace-pre-line">
                          <span className="font-semibold">طلب العميل: </span>
                          {c.message}
                        </p>
                      )}
                      <label className="block">
                        <span className="text-xs font-semibold text-navy">ملاحظات داخلية</span>
                        <textarea
                          rows={3}
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          disabled={allowed === false}
                          placeholder="سجّل ملخص التواصل والخطوة التالية"
                          className={cn(field, "mt-1.5 resize-none")}
                        />
                      </label>
                      <div>
                        <button
                          type="button"
                          onClick={() => saveNote(c.id)}
                          disabled={savingNote || allowed === false}
                          className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                        >
                          {savingNote ? "جارٍ الحفظ…" : "حفظ الملاحظة"}
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
