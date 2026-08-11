import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { mapProject, sortProjects, type Project, type ProjectRow } from "@/data/projects";
import { Logo } from "@/components/masar/navigation";
import { cn } from "@/lib/utils";

const title = "لوحة التحكم | AMA";
const description =
  "إدارة الأعمال المعروضة في موقع شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";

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
  component: AdminPage,
});

const SELECT =
  "id, slug, title, url, preview_image, category, description, featured, sort_order, tags";

type Draft = {
  slug: string;
  title: string;
  url: string;
  preview_image: string;
  category: string;
  description: string;
  featured: boolean;
  sort_order: number;
  tags: string;
  published: boolean;
};

const emptyDraft: Draft = {
  slug: "",
  title: "",
  url: "",
  preview_image: "",
  category: "تصميم وتطوير موقع إلكتروني",
  description: "",
  featured: false,
  sort_order: 100,
  tags: "",
  published: true,
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function AdminPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.from("projects").select(SELECT);
    if (error) setMsg("تعذّر تحميل الأعمال: " + error.message);
    setItems(sortProjects(((data ?? []) as ProjectRow[]).map(mapProject)));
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

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  function startEdit(p: Project) {
    setEditingId(p.id);
    setDraft({
      slug: p.slug,
      title: p.title,
      url: p.url,
      preview_image: p.previewImage ?? "",
      category: p.category,
      description: p.description,
      featured: p.featured,
      sort_order: p.order,
      tags: p.tags.join("، "),
      published: true,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const payload = {
      slug: draft.slug.trim(),
      title: draft.title.trim(),
      url: draft.url.trim(),
      preview_image: draft.preview_image.trim() || null,
      category: draft.category.trim(),
      description: draft.description.trim(),
      featured: draft.featured,
      sort_order: Number(draft.sort_order) || 0,
      tags: draft.tags
        .split(/[،,]/)
        .map((t) => t.trim())
        .filter(Boolean),
      published: draft.published,
    };
    const res = editingId
      ? await supabase.from("projects").update(payload).eq("id", editingId)
      : await supabase.from("projects").insert(payload);
    setSaving(false);
    if (res.error) return setMsg("تعذّر الحفظ: " + res.error.message);
    setMsg(editingId ? "تم تحديث العمل." : "تمت إضافة العمل.");
    setEditingId(null);
    setDraft(emptyDraft);
    await load();
  }

  async function remove(id: string) {
    if (!window.confirm("حذف هذا العمل نهائيًا؟")) return;
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) return setMsg("تعذّر الحذف: " + error.message);
    await load();
  }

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
              to="/admin/customers"
              className="text-sm font-semibold text-navy hover:text-primary"
            >
              العملاء
            </Link>
            <Link
              to="/admin/services"
              className="text-sm font-semibold text-navy hover:text-primary"
            >
              الخدمات
            </Link>
            <Link to="/portfolio" className="text-sm font-semibold text-navy hover:text-primary">
              عرض الأعمال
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
        <h1 className="text-2xl font-extrabold text-navy">لوحة التحكم — الأعمال</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          الأعمال المنشورة تظهر مباشرة في الصفحة الرئيسية وصفحة الأعمال.
        </p>

        {allowed === false && (
          <p className="mt-6 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
            حسابك ليس ضمن المسؤولين بعد، لذلك الإضافة والتعديل معطّلان. اطلب من مسؤول النظام منحك
            صلاحية admin.
          </p>
        )}
        {msg && (
          <p className="mt-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
            {msg}
          </p>
        )}

        <form
          onSubmit={save}
          className="mt-8 rounded-3xl border border-hairline bg-background p-6 shadow-soft"
        >
          <h2 className="text-lg font-bold text-navy">
            {editingId ? "تعديل عمل" : "إضافة عمل جديد"}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-navy">
              الاسم
              <input
                required
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              المعرّف (slug)
              <input
                required
                dir="ltr"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              الرابط
              <input
                required
                dir="ltr"
                type="url"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              رابط اللقطة (اختياري)
              <input
                dir="ltr"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.preview_image}
                onChange={(e) => setDraft({ ...draft, preview_image: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              التصنيف
              <input
                required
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
              الوصف
              <textarea
                required
                rows={3}
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              الترتيب
              <input
                type="number"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.sort_order}
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
              />
            </label>
            <div className="flex items-end gap-6 text-sm font-semibold text-navy">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                />
                عمل مميّز
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                />
                منشور
              </label>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving || allowed === false}
              className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : editingId ? "حفظ التعديل" : "إضافة العمل"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setDraft(emptyDraft);
                }}
                className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy"
              >
                إلغاء
              </button>
            )}
          </div>
        </form>

        <section className="mt-10">
          <h2 className="text-lg font-bold text-navy">الأعمال ({items.length})</h2>
          {loading ? (
            <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {items.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-hairline bg-background p-4"
                >
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-hairline bg-mist">
                    {p.previewImage && (
                      <img
                        src={p.previewImage}
                        alt={`لقطة من موقع ${p.title}`}
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                    )}
                  </div>
                  <div className="min-w-40 flex-1">
                    <p className="font-bold text-navy">
                      {p.title}
                      {p.featured && <span className="mr-2 text-xs text-primary">مميّز</span>}
                    </p>
                    <p dir="ltr" className="text-xs text-muted-foreground">
                      {p.url}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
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
      </main>
    </div>
  );
}
