import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { PersonAvatar } from "@/components/masar/person-avatar";
import { cn } from "@/lib/utils";

const title = "آراء العملاء | AMA BUSINESS SOLUTIONS";

export const Route = createFileRoute("/_authenticated/admin_/testimonials")({
  head: () => ({
    meta: [{ title }, { name: "robots", content: "noindex" }],
  }),
  component: TestimonialsAdmin,
});

type Gender = "male" | "female" | "";

type Row = {
  id: string;
  client_name: string;
  client_role: string;
  quote: string;
  service: string;
  is_active: boolean;
  is_temporary: boolean;
  sort_order: number;
  avatar_url: string | null;
  gender: "male" | "female" | null;
};

const SELECT =
  "id, client_name, client_role, quote, service, is_active, is_temporary, sort_order, avatar_url, gender";

const emptyDraft = {
  client_name: "",
  client_role: "",
  quote: "",
  service: "",
  is_active: true,
  is_temporary: true,
  sort_order: 100,
  avatar_url: "",
  gender: "" as Gender,
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const AVATAR_BUCKET = "testimonial-avatars";

function TestimonialsAdmin() {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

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
      avatar_url: draft.avatar_url.trim() || null,
      gender: draft.gender || null,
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

  /** رفع صورة إلى تخزين Supabase (bucket عام للقراءة) وتعبئة رابطها في المسودة. */
  async function uploadAvatar(file: File) {
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, file, {
      cacheControl: "31536000",
      ...(file.type ? { contentType: file.type } : {}),
    });
    if (error) {
      setUploading(false);
      toast.error("تعذّر رفع الصورة: " + error.message);
      return;
    }
    const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
    setDraft((d) => ({ ...d, avatar_url: data.publicUrl }));
    setUploading(false);
    toast.success("تم رفع الصورة.");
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
      avatar_url: row.avatar_url ?? "",
      gender: row.gender ?? "",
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
          <label className="text-sm">
            <span className="mb-1.5 block font-medium text-navy">جنس العميل</span>
            <select
              className={field}
              value={draft.gender}
              onChange={(e) => setDraft({ ...draft, gender: e.target.value as Gender })}
            >
              <option value="">غير محدد (فيكتور رجل افتراضيًا)</option>
              <option value="male">رجل</option>
              <option value="female">سيدة</option>
            </select>
          </label>
          <div className="text-sm sm:col-span-2">
            <span className="mb-1.5 block font-medium text-navy">صورة العميل</span>
            <div className="flex flex-wrap items-center gap-3">
              <PersonAvatar
                avatarUrl={draft.avatar_url || null}
                gender={draft.gender || null}
                name={draft.client_name || "عميل"}
                className="h-12 w-12"
              />
              <input
                type="url"
                placeholder="رابط صورة (اختياري)"
                className={cn(field, "max-w-xs flex-1")}
                value={draft.avatar_url}
                onChange={(e) => setDraft({ ...draft, avatar_url: e.target.value })}
              />
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void uploadAvatar(file);
                }}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInput.current?.click()}
                className="rounded-full border border-hairline px-4 py-2 text-xs font-semibold text-navy hover:border-primary hover:text-primary disabled:opacity-60"
              >
                {uploading ? "جارٍ الرفع…" : "رفع صورة"}
              </button>
              {draft.avatar_url && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, avatar_url: "" })}
                  className="text-xs font-semibold text-muted-foreground hover:text-destructive"
                >
                  إزالة الصورة
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              بلا صورة، تُعرض للزائر فيكتور خطي حسب الجنس المحدَّد أعلاه (رجل افتراضيًا).
            </p>
          </div>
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
                <PersonAvatar avatarUrl={r.avatar_url} gender={r.gender} name={r.client_name} />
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
