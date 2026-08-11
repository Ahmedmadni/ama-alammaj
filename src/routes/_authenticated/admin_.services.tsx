import { useEffect, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/masar/navigation";
import { cn } from "@/lib/utils";

const title = "الخدمات | AMA";
const description = "إدارة خدمات شركة العماج محمد عبدالرحمن للخدمات المتكاملة (AMA).";

export const Route = createFileRoute("/_authenticated/admin_/services")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ServicesAdminPage,
});

const SELECT =
  "id, slug, title, short_desc, intro, icon, image, category, includes, outcomes, cta_label, cta_url, is_active, show_homepage, sort_order";

type Row = {
  id: string;
  slug: string;
  title: string;
  short_desc: string;
  intro: string | null;
  icon: string;
  image: string | null;
  category: string;
  includes: string[];
  outcomes: string[];
  cta_label: string | null;
  cta_url: string | null;
  is_active: boolean;
  show_homepage: boolean;
  sort_order: number;
};

type Draft = {
  slug: string;
  title: string;
  short_desc: string;
  intro: string;
  icon: string;
  image: string;
  category: string;
  includes: string;
  outcomes: string;
  cta_label: string;
  cta_url: string;
  is_active: boolean;
  show_homepage: boolean;
  sort_order: number;
};

const emptyDraft: Draft = {
  slug: "",
  title: "",
  short_desc: "",
  intro: "",
  icon: "layers",
  image: "",
  category: "الحلول الرقمية",
  includes: "",
  outcomes: "",
  cta_label: "",
  cta_url: "",
  is_active: true,
  show_homepage: true,
  sort_order: 100,
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const toList = (s: string) =>
  s
    .split(/\r?\n|،|,/)
    .map((t) => t.trim())
    .filter(Boolean);

function ServicesAdminPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("services")
      .select(SELECT)
      .order("sort_order", { ascending: true });
    if (error) setMsg("تعذّر تحميل الخدمات: " + error.message);
    setItems((data ?? []) as Row[]);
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

  function startEdit(s: Row) {
    setEditingId(s.id);
    setDraft({
      slug: s.slug,
      title: s.title,
      short_desc: s.short_desc,
      intro: s.intro ?? "",
      icon: s.icon,
      image: s.image ?? "",
      category: s.category,
      includes: (s.includes ?? []).join("\n"),
      outcomes: (s.outcomes ?? []).join("\n"),
      cta_label: s.cta_label ?? "",
      cta_url: s.cta_url ?? "",
      is_active: s.is_active,
      show_homepage: s.show_homepage,
      sort_order: s.sort_order,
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
      short_desc: draft.short_desc.trim(),
      intro: draft.intro.trim() || null,
      icon: draft.icon.trim() || "layers",
      image: draft.image.trim() || null,
      category: draft.category.trim(),
      includes: toList(draft.includes),
      outcomes: toList(draft.outcomes),
      cta_label: draft.cta_label.trim() || null,
      cta_url: draft.cta_url.trim() || null,
      is_active: draft.is_active,
      show_homepage: draft.show_homepage,
      sort_order: Number(draft.sort_order) || 0,
    };
    const res = editingId
      ? await supabase.from("services").update(payload).eq("id", editingId)
      : await supabase.from("services").insert(payload);
    setSaving(false);
    if (res.error) return setMsg("تعذّر الحفظ: " + res.error.message);
    setMsg(editingId ? "تم تحديث الخدمة." : "تمت إضافة الخدمة.");
    setEditingId(null);
    setDraft(emptyDraft);
    await load();
  }

  async function toggleActive(s: Row) {
    const { error } = await supabase
      .from("services")
      .update({ is_active: !s.is_active })
      .eq("id", s.id);
    if (error) return setMsg("تعذّر تحديث الحالة: " + error.message);
    setItems((prev) => prev.map((r) => (r.id === s.id ? { ...r, is_active: !r.is_active } : r)));
  }

  async function remove(id: string) {
    if (!window.confirm("حذف هذه الخدمة نهائيًا؟")) return;
    const { error } = await supabase.from("services").delete().eq("id", id);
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
            <Link to="/admin" className="text-sm font-semibold text-navy hover:text-primary">
              الأعمال
            </Link>
            <Link
              to="/admin/requests"
              className="text-sm font-semibold text-navy hover:text-primary"
            >
              الطلبات
            </Link>
            <Link
              to="/admin/customers"
              className="text-sm font-semibold text-navy hover:text-primary"
            >
              العملاء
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
        <h1 className="text-2xl font-extrabold text-navy">لوحة التحكم — الخدمات</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          الخدمات النشطة تظهر في صفحة الحلول وصفحات تفاصيلها.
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
            {editingId ? "تعديل خدمة" : "إضافة خدمة جديدة"}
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
              التصنيف
              <input
                required
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              الأيقونة
              <input
                dir="ltr"
                placeholder="rocket, monitor, trending, settings, layers, users"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.icon}
                onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy md:col-span-2">
              الوصف المختصر
              <input
                required
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.short_desc}
                onChange={(e) => setDraft({ ...draft, short_desc: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy md:col-span-2">
              الوصف التفصيلي
              <textarea
                rows={3}
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.intro}
                onChange={(e) => setDraft({ ...draft, intro: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              ماذا يشمل (سطر لكل عنصر)
              <textarea
                rows={4}
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.includes}
                onChange={(e) => setDraft({ ...draft, includes: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              النتائج المتوقعة (سطر لكل عنصر)
              <textarea
                rows={4}
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.outcomes}
                onChange={(e) => setDraft({ ...draft, outcomes: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              رابط الصورة (اختياري)
              <input
                dir="ltr"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.image}
                onChange={(e) => setDraft({ ...draft, image: e.target.value })}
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
            <label className="text-sm font-semibold text-navy">
              نص زر الإجراء (اختياري)
              <input
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.cta_label}
                onChange={(e) => setDraft({ ...draft, cta_label: e.target.value })}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              رابط زر الإجراء (اختياري)
              <input
                dir="ltr"
                className={cn(field, "mt-1.5 font-normal")}
                value={draft.cta_url}
                onChange={(e) => setDraft({ ...draft, cta_url: e.target.value })}
              />
            </label>
            <div className="flex items-end gap-6 text-sm font-semibold text-navy">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.is_active}
                  onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                />
                نشِطة
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.show_homepage}
                  onChange={(e) => setDraft({ ...draft, show_homepage: e.target.checked })}
                />
                تظهر في الرئيسية
              </label>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving || allowed === false}
              className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : editingId ? "حفظ التعديل" : "إضافة الخدمة"}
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
          <h2 className="text-lg font-bold text-navy">الخدمات ({items.length})</h2>
          {loading ? (
            <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
          ) : items.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
              لا توجد خدمات بعد.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {items.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-4 rounded-2xl border border-hairline bg-background p-4"
                >
                  <div className="min-w-40 flex-1">
                    <p className="font-bold text-navy">
                      {s.title}
                      {!s.is_active && (
                        <span className="mr-2 text-xs text-muted-foreground">غير نشطة</span>
                      )}
                      {s.show_homepage && (
                        <span className="mr-2 text-xs text-primary">الرئيسية</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {s.category} · ترتيب {s.sort_order}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleActive(s)}
                      disabled={allowed === false}
                      className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy disabled:opacity-50"
                    >
                      {s.is_active ? "إيقاف" : "تفعيل"}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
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
