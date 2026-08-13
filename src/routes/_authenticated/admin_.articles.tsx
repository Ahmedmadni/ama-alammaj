import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { cn } from "@/lib/utils";

const title = "المقالات | شركة العماج AMA";
const description =
  "إدارة مقالات المدوّنة في موقع شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";

export const Route = createFileRoute("/_authenticated/admin_/articles")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ArticlesAdminPage,
});

const SELECT =
  "id, slug, title, excerpt, content, cover_image, category, tags, published, published_at, created_at, updated_at, seo_title, seo_description";

type Row = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image: string | null;
  category: string;
  tags: string[];
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  seo_title: string | null;
  seo_description: string | null;
};

type Draft = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image: string;
  category: string;
  tags: string;
  published: boolean;
  seo_title: string;
  seo_description: string;
};

const emptyDraft: Draft = {
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  cover_image: "",
  category: "",
  tags: "",
  published: false,
  seo_title: "",
  seo_description: "",
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-SA");
}

function ArticlesAdminPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("articles")
      .select(SELECT)
      .order("created_at", { ascending: false });
    if (error) setMsg("تعذّر تحميل المقالات: " + error.message);
    setItems((data ?? []) as Row[]);
    setLoading(false);
  }, []);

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
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((a) => {
      if (statusFilter === "published" && !a.published) return false;
      if (statusFilter === "draft" && a.published) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return a.title.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    });
  }, [items, search, statusFilter]);

  function startEdit(row: Row) {
    setEditingId(row.id);
    setFormOpen(true);
    setDraft({
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      content: row.content,
      cover_image: row.cover_image ?? "",
      category: row.category,
      tags: row.tags.join("، "),
      published: row.published,
      seo_title: row.seo_title ?? "",
      seo_description: row.seo_description ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim() || !draft.slug.trim()) {
      return setMsg("العنوان والمعرّف (slug) مطلوبان.");
    }
    setSaving(true);
    setMsg(null);
    const payload = {
      slug: draft.slug.trim(),
      title: draft.title.trim(),
      excerpt: draft.excerpt.trim(),
      content: draft.content,
      cover_image: draft.cover_image.trim() || null,
      category: draft.category.trim(),
      tags: draft.tags
        .split(/[،,]/)
        .map((t) => t.trim())
        .filter(Boolean),
      published: draft.published,
      seo_title: draft.seo_title.trim() || null,
      seo_description: draft.seo_description.trim() || null,
    };
    const res = editingId
      ? await supabase.from("articles").update(payload).eq("id", editingId)
      : await supabase.from("articles").insert(payload);
    setSaving(false);
    if (res.error) return setMsg("تعذّر الحفظ: " + res.error.message);
    setMsg(editingId ? "تم تحديث المقال." : "تمت إضافة المقال.");
    setEditingId(null);
    setFormOpen(false);
    setDraft({ ...emptyDraft });
    await load();
  }

  async function togglePublished(row: Row) {
    const { error } = await supabase
      .from("articles")
      .update({ published: !row.published })
      .eq("id", row.id);
    if (error) return setMsg("تعذّر تغيير حالة النشر: " + error.message);
    await load();
  }

  async function remove(row: Row) {
    if (!window.confirm(`حذف مقال «${row.title}» نهائيًا؟ لا يمكن التراجع.`)) return;
    const { error } = await supabase.from("articles").delete().eq("id", row.id);
    if (error) return setMsg("تعذّر الحذف: " + error.message);
    setMsg("تم حذف المقال.");
    await load();
  }

  return (
    <AdminShell title="المقالات" description="مقالات المدوّنة المنشورة تظهر مباشرة في صفحة /blog.">
      {allowed === false && (
        <p className="mt-2 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
          حسابك ليس ضمن المسؤولين بعد، لذلك الإضافة والتعديل معطّلان. اطلب من مسؤول النظام منحك
          صلاحية admin.
        </p>
      )}
      {msg && (
        <p className="mt-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
          {msg}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            placeholder="بحث بالعنوان أو التصنيف…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(field, "w-56")}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className={cn(field, "w-40")}
          >
            <option value="all">الكل</option>
            <option value="published">منشور</option>
            <option value="draft">مسودة</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormOpen((v) => !v);
            setEditingId(null);
            setDraft({ ...emptyDraft });
          }}
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          {formOpen ? "إغلاق" : "+ إضافة مقال"}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={save}
          className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft"
        >
          <h2 className="text-lg font-bold text-navy">
            {editingId ? "تعديل مقال" : "إضافة مقال جديد"}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-navy">
              العنوان *
              <input
                required
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              المعرّف (slug) *
              <input
                required
                dir="ltr"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              التصنيف
              <input
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              الوسوم (افصل بفاصلة)
              <input
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy md:col-span-2">
              رابط صورة الغلاف (اختياري)
              <input
                dir="ltr"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.cover_image}
                onChange={(e) => setDraft({ ...draft, cover_image: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy md:col-span-2">
              مقتطف قصير
              <textarea
                rows={2}
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.excerpt}
                onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy md:col-span-2">
              المحتوى (Markdown مبسّط: # عنوان، **تشديد**، - قائمة، ‎&gt; اقتباس، [رابط](/مسار))
              <textarea
                rows={14}
                dir="rtl"
                className={cn(field, "mt-1.5 font-normal leading-relaxed")}
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              عنوان SEO (اختياري)
              <input
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.seo_title}
                onChange={(e) => setDraft({ ...draft, seo_title: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              وصف SEO (اختياري)
              <input
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.seo_description}
                onChange={(e) => setDraft({ ...draft, seo_description: e.target.value })}
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold text-navy">
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
              />
              منشور (يظهر في /blog)
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving || allowed === false}
              className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : editingId ? "حفظ التعديل" : "إضافة المقال"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setFormOpen(false);
                  setDraft({ ...emptyDraft });
                }}
                className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy"
              >
                إلغاء
              </button>
            )}
          </div>
        </form>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-bold text-navy">المقالات ({filtered.length})</h2>
        {loading ? (
          <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : filtered.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">لا توجد مقالات مطابقة.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {filtered.map((a) => (
              <li
                key={a.id}
                className={cn(
                  "flex flex-wrap items-center gap-4 rounded-2xl border bg-background p-4",
                  a.published ? "border-hairline" : "border-hairline/60 opacity-70",
                )}
              >
                <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-hairline bg-mist">
                  {a.cover_image && (
                    <img
                      src={a.cover_image}
                      alt={`صورة غلاف مقال ${a.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="min-w-40 flex-1">
                  <p className="font-bold text-navy">
                    {a.title}
                    <span
                      className={cn(
                        "mr-2 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        a.published ? "bg-growth/10 text-growth" : "bg-mist text-muted-foreground",
                      )}
                    >
                      {a.published ? "منشور" : "مسودة"}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {a.category || "بلا تصنيف"} ·{" "}
                    {a.published_at ? formatDate(a.published_at) : formatDate(a.created_at)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => togglePublished(a)}
                    disabled={allowed === false}
                    className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary disabled:opacity-50"
                  >
                    {a.published ? "إخفاء" : "نشر"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(a)}
                    className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(a)}
                    disabled={allowed === false}
                    className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-destructive disabled:opacity-50"
                  >
                    حذف
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminShell>
  );
}
