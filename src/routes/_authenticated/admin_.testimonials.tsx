import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { cn } from "@/lib/utils";

const title = "آراء العملاء | AMA BUSINESS SOLUTIONS";

export const Route = createFileRoute("/_authenticated/admin_/testimonials")({
  head: () => ({
    meta: [{ title }, { name: "robots", content: "noindex" }],
  }),
  component: TestimonialsAdmin,
});

type Row = {
  id: string;
  client_name: string;
  client_role: string;
  quote: string;
  service: string;
  is_active: boolean;
  is_temporary: boolean;
  sort_order: number;
};

const SELECT = "id, client_name, client_role, quote, service, is_active, is_temporary, sort_order";

const emptyDraft = {
  client_name: "",
  client_role: "",
  quote: "",
  service: "",
  is_active: true,
  is_temporary: true,
  sort_order: 100,
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

function TestimonialsAdmin() {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("testimonials")
      .select(SELECT)
      .order("sort_order", { ascending: true });
    if (error) setMsg("تعذّر تحميل الآراء: " + error.message);
    setItems((data ?? []) as Row[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.client_name.trim() || !draft.quote.trim()) {
      return setMsg("الاسم ونص الرأي مطلوبان.");
    }
    setSaving(true);
    setMsg(null);
    const payload = {
      client_name: draft.client_name.trim(),
      client_role: draft.client_role.trim(),
      quote: draft.quote.trim(),
      service: draft.service.trim(),
      is_active: draft.is_active,
      is_temporary: draft.is_temporary,
      sort_order: Number(draft.sort_order) || 100,
    };
    const { error } = editing
      ? await supabase.from("testimonials").update(payload).eq("id", editing)
      : await supabase.from("testimonials").insert(payload);
    setSaving(false);
    if (error) return setMsg("تعذّر الحفظ: " + error.message);
    setMsg(editing ? "تم تحديث الرأي." : "تمت إضافة الرأي.");
    setEditing(null);
    setAddOpen(false);
    setDraft({ ...emptyDraft });
    await load();
  }

  async function toggleActive(row: Row) {
    const { error } = await supabase
      .from("testimonials")
      .update({ is_active: !row.is_active })
      .eq("id", row.id);
    if (error) return setMsg("تعذّر تغيير الحالة: " + error.message);
    setItems((p) => p.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r)));
  }

  async function move(row: Row, delta: number) {
    const next = Math.max(0, row.sort_order + delta * 10);
    const { error } = await supabase
      .from("testimonials")
      .update({ sort_order: next })
      .eq("id", row.id);
    if (error) return setMsg("تعذّر تغيير الترتيب: " + error.message);
    await load();
  }

  async function remove(row: Row) {
    if (!confirm(`حذف رأي «${row.client_name}»؟ لا يمكن التراجع.`)) return;
    const { error } = await supabase.from("testimonials").delete().eq("id", row.id);
    if (error) return setMsg("تعذّر الحذف: " + error.message);
    setMsg("تم حذف الرأي.");
    await load();
  }

  function startEdit(row: Row) {
    setEditing(row.id);
    setAddOpen(true);
    setDraft({
      client_name: row.client_name,
      client_role: row.client_role,
      quote: row.quote,
      service: row.service,
      is_active: row.is_active,
      is_temporary: row.is_temporary,
      sort_order: row.sort_order,
    });
  }

  return (
    <AdminShell title="آراء العملاء">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          يظهر للزائر الآراء المفعّلة فقط، حسب ترتيب العرض. الرأي الموسوم «توضيحي» يُعرض مع إفصاح
          واضح بأنه نموذج مؤقت.
        </p>
        <button
          type="button"
          onClick={() => {
            setAddOpen((v) => !v);
            setEditing(null);
            setDraft({ ...emptyDraft });
          }}
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          {addOpen ? "إغلاق" : "+ إضافة رأي"}
        </button>
      </div>

      {msg && (
        <div className="mb-5 rounded-xl border border-hairline bg-mist px-4 py-3 text-sm text-navy">
          {msg}
        </div>
      )}

      {addOpen && (
        <form
          onSubmit={save}
          className="mb-8 grid gap-4 rounded-2xl border border-hairline bg-background p-5 sm:grid-cols-2"
        >
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-navy">اسم العميل *</span>
            <input
              className={field}
              value={draft.client_name}
              onChange={(e) => setDraft({ ...draft, client_name: e.target.value })}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-navy">المسمى / المجال</span>
            <input
              className={field}
              value={draft.client_role}
              onChange={(e) => setDraft({ ...draft, client_role: e.target.value })}
            />
          </label>
          <label className="text-sm sm:col-span-2">
            <span className="mb-1.5 block font-medium text-navy">نص الرأي *</span>
            <textarea
              rows={3}
              className={field}
              value={draft.quote}
              onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-navy">الخدمة المرتبطة</span>
            <input
              className={field}
              value={draft.service}
              onChange={(e) => setDraft({ ...draft, service: e.target.value })}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-navy">ترتيب العرض</span>
            <input
              type="number"
              className={field}
              value={draft.sort_order}
              onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-navy">
            <input
              type="checkbox"
              checked={draft.is_active}
              onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
            />
            مفعّل (يظهر في الموقع)
          </label>
          <label className="flex items-center gap-2 text-sm text-navy">
            <input
              type="checkbox"
              checked={draft.is_temporary}
              onChange={(e) => setDraft({ ...draft, is_temporary: e.target.checked })}
            />
            نموذج توضيحي مؤقت (ليس شهادة موثّقة)
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : editing ? "حفظ التعديل" : "إضافة الرأي"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">لا توجد آراء بعد.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((r) => (
            <li
              key={r.id}
              className={cn(
                "rounded-2xl border bg-background p-5",
                r.is_active ? "border-hairline" : "border-hairline/60 opacity-60",
              )}
            >
              <div className="flex flex-wrap items-start gap-3">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky text-xs font-bold text-primary"
                  aria-hidden
                >
                  {initials(r.client_name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-navy">{r.client_name}</span>
                    {r.client_role && (
                      <span className="text-xs text-muted-foreground">{r.client_role}</span>
                    )}
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        r.is_temporary
                          ? "bg-mist text-muted-foreground"
                          : "bg-growth/10 text-growth",
                      )}
                    >
                      {r.is_temporary ? "توضيحي مؤقت" : "شهادة موثّقة"}
                    </span>
                    <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] text-navy/60">
                      ترتيب {r.sort_order}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-navy/80">{r.quote}</p>
                  {r.service && (
                    <p className="mt-2 text-xs font-medium text-primary">{r.service}</p>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-hairline pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => toggleActive(r)}
                  className="rounded-full border border-hairline px-3 py-1.5 font-semibold text-navy hover:border-primary hover:text-primary"
                >
                  {r.is_active ? "إخفاء" : "تفعيل"}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(r)}
                  className="rounded-full border border-hairline px-3 py-1.5 font-semibold text-navy hover:border-primary hover:text-primary"
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => move(r, -1)}
                  className="rounded-full border border-hairline px-3 py-1.5 text-navy hover:border-primary"
                >
                  ↑ تقديم
                </button>
                <button
                  type="button"
                  onClick={() => move(r, 1)}
                  className="rounded-full border border-hairline px-3 py-1.5 text-navy hover:border-primary"
                >
                  ↓ تأخير
                </button>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  className="rounded-full border border-destructive/40 px-3 py-1.5 font-semibold text-destructive hover:bg-destructive/5"
                >
                  حذف
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
