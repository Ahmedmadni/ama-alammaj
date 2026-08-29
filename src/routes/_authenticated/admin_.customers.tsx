import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { ReasonDialog } from "@/components/masar/reason-dialog";
import { leadStatuses, leadStatusLabel } from "@/data/lead-status";
import { isCurrentUserAdmin, notifyPendingChanged } from "@/lib/admin-review";
import { isOperationalRequest, OPERATIONAL_STATUSES } from "@/lib/operational-requests";
import { PERMISSIONS } from "@/lib/permissions";
import {
  buildTemplateCsv,
  importColumns,
  parseCsv,
  validateRows,
  type ParsedCustomer,
} from "@/lib/customer-import";
import { cn } from "@/lib/utils";

const title = "العملاء | AMA BUSINESS SOLUTIONS";
const description = "متابعة العملاء المعتمدين والمُسنَدين إلى فريق AMA BUSINESS SOLUTIONS.";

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
  assigned_to: string | null;
  service_value: number | null;
  value_confirmed_at: string | null;
};

const SELECT =
  "id, name, phone, email, company, service, message, notes, source, status, created_at, assigned_to, service_value, value_confirmed_at";

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const emptyDraft = {
  name: "",
  phone: "",
  email: "",
  company: "",
  service: "",
  source: "إضافة يدوية",
  // كل عميل جديد يدخل دورة المراجعة أولًا، ثم يظهر هنا بعد الاعتماد والإسناد.
  status: "new",
  notes: "",
};

function CustomersPage() {
  const { user, permissions } = useRouteContext({ from: "/_authenticated" });
  // الموظف (read_all دون requests.assign) يرى العملاء المُسنَدين إليه فقط؛
  // الإدمن (يملك assign) يرى الجميع. قيمة المبيعات تظهر لطاقم الطلبات (read_all).
  const canSeeAllCustomers = permissions.has(PERMISSIONS.requestsAssign);
  const canViewSalesValue = permissions.has(PERMISSIONS.requestsReadAll);
  const [items, setItems] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // إضافة عميل جديد
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ ...emptyDraft });
  const [saving, setSaving] = useState(false);

  // حذف نهائي (Admin فقط) عبر admin_delete_service_request(_id, _reason)
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState(false);

  // استيراد
  const [importOpen, setImportOpen] = useState(false);
  const [preview, setPreview] = useState<ParsedCustomer[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("service_requests")
      .select(SELECT)
      .in("status", [...OPERATIONAL_STATUSES])
      .not("assigned_to", "is", null)
      .order("created_at", { ascending: false });
    if (err) setError("تعذّر تحميل العملاء: " + err.message);
    setItems(((data ?? []) as Customer[]).filter(isOperationalRequest));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    isCurrentUserAdmin().then(setIsAdmin);
  }, [load]);

  async function deleteCustomer(reason: string) {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error: err } = await supabase.rpc("admin_delete_service_request", {
      _id: deleteTarget.id,
      _reason: reason,
    });
    setDeleting(false);
    if (err) {
      toast.error("تعذّر حذف العميل: " + err.message);
      return;
    }
    toast.success(`تم حذف بيانات «${deleteTarget.name}» نهائيًا.`);
    setItems((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    if (expanded === deleteTarget.id) setExpanded(null);
    setDeleteTarget(null);
    notifyPendingChanged();
  }

  async function updateStatus(id: string, status: string) {
    const { error: err } = await supabase.from("service_requests").update({ status }).eq("id", id);
    if (err) return setMsg("تعذّر تحديث الحالة: " + err.message);
    setItems((prev) =>
      prev
        .map((r) => (r.id === id ? { ...r, status } : r))
        .filter(isOperationalRequest),
    );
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

  async function addCustomer(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const { error: err } = await supabase.from("service_requests").insert({
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim() || null,
      company: draft.company.trim() || null,
      service: draft.service.trim() || "غير محدد",
      source: draft.source.trim() || "إضافة يدوية",
      status: "new",
      notes: draft.notes.trim() || null,
    });
    setSaving(false);
    if (err) return setMsg("تعذّر إضافة العميل: " + err.message);
    setMsg("تمت إضافة العميل إلى قائمة المراجعة لاعتماده وإسناده.");
    setAddOpen(false);
    setDraft({ ...emptyDraft });
    notifyPendingChanged();
    await load();
  }

  function downloadTemplate() {
    const blob = new Blob([buildTemplateCsv()], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "قالب-استيراد-العملاء.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setMsg(null);
    const text = await file.text();
    const existingPhones = new Set(items.map((c) => c.phone.replace(/[\s-]/g, "")));
    setPreview(validateRows(parseCsv(text), existingPhones));
  }

  async function confirmImport() {
    if (!preview) return;
    const valid = preview.filter((r) => r.errors.length === 0 && !r.duplicate);
    if (valid.length === 0) return setMsg("لا توجد صفوف صالحة للاستيراد.");
    setImporting(true);
    const { error: err } = await supabase.from("service_requests").insert(
      valid.map((r) => ({
        name: r.name,
        phone: r.phone,
        email: r.email || null,
        company: r.company || null,
        service: r.service,
        source: r.source,
        status: "new",
        notes: r.notes || null,
      })),
    );
    setImporting(false);
    if (err) return setMsg("تعذّر الاستيراد: " + err.message);
    setMsg(`تم استيراد ${valid.length} سجل وإرساله إلى قائمة المراجعة.`);
    setPreview(null);
    setFileName("");
    setImportOpen(false);
    if (fileRef.current) fileRef.current.value = "";
    notifyPendingChanged();
    await load();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((r) => {
      // الموظف يرى العملاء المُسنَدين إليه فقط؛ الإدمن يرى الجميع.
      const matchesScope = canSeeAllCustomers || r.assigned_to === user.id;
      const matchesStatus = statusFilter === "all" || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.email ?? "").toLowerCase().includes(q) ||
        (r.company ?? "").toLowerCase().includes(q);
      return matchesScope && matchesStatus && matchesSearch;
    });
  }, [items, search, statusFilter, canSeeAllCustomers, user.id]);

  // إجمالي قيمة المبيعات المعتمدة عبر ما يراه هذا المستخدم فعليًا (بعد الفلترة).
  const confirmedSalesTotal = useMemo(
    () =>
      filtered.reduce(
        (sum, r) => (r.value_confirmed_at ? sum + Number(r.service_value ?? 0) : sum),
        0,
      ),
    [filtered],
  );

  const validCount = preview?.filter((r) => r.errors.length === 0 && !r.duplicate).length ?? 0;
  const errorCount = preview?.filter((r) => r.errors.length > 0).length ?? 0;
  const dupCount = preview?.filter((r) => r.duplicate && r.errors.length === 0).length ?? 0;

  return (
    <AdminShell
      title="العملاء"
      description="العملاء الذين تم اعتماد طلباتهم وإسنادها لموظف، مع ملاحظات داخلية لكل عميل."
    >
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            setAddOpen((v) => !v);
            setImportOpen(false);
          }}
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary"
        >
          + إضافة عميل جديد
        </button>
        <button
          type="button"
          onClick={() => {
            setImportOpen((v) => !v);
            setAddOpen(false);
          }}
          className="rounded-full border border-hairline px-5 py-2.5 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
        >
          استيراد من Excel
        </button>
      </div>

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

      {addOpen && (
        <form
          onSubmit={addCustomer}
          className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft"
        >
          <h2 className="text-lg font-bold text-navy">إضافة عميل جديد</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            سيُضاف السجل إلى قائمة المراجعة أولًا، ولن يظهر ضمن العملاء حتى الاعتماد والإسناد.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-navy">
              اسم العميل *
              <input
                required
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className={cn(field, "mt-1.5 font-normal")}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              رقم الجوال *
              <input
                required
                dir="ltr"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className={cn(field, "mt-1.5 font-normal")}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              البريد الإلكتروني
              <input
                type="email"
                dir="ltr"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className={cn(field, "mt-1.5 font-normal")}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              اسم الشركة
              <input
                value={draft.company}
                onChange={(e) => setDraft({ ...draft, company: e.target.value })}
                className={cn(field, "mt-1.5 font-normal")}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              الخدمة / الاهتمام
              <input
                value={draft.service}
                onChange={(e) => setDraft({ ...draft, service: e.target.value })}
                className={cn(field, "mt-1.5 font-normal")}
              />
            </label>
            <label className="text-sm font-semibold text-navy">
              المصدر
              <input
                value={draft.source}
                onChange={(e) => setDraft({ ...draft, source: e.target.value })}
                className={cn(field, "mt-1.5 font-normal")}
              />
            </label>
            <label className="text-sm font-semibold text-navy md:col-span-2">
              ملاحظات
              <textarea
                rows={3}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                className={cn(field, "mt-1.5 resize-none font-normal")}
              />
            </label>
          </div>
          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? "جارٍ الحفظ…" : "إرسال للمراجعة"}
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {importOpen && (
        <div className="mt-6 rounded-3xl border border-hairline bg-background p-6 shadow-soft">
          <h2 className="text-lg font-bold text-navy">استيراد العملاء</h2>
          <p className="mt-2 text-xs text-muted-foreground">
            السجلات المستوردة تدخل قائمة المراجعة أولًا ثم تظهر هنا بعد الاعتماد والإسناد.
          </p>
          <ol className="mt-4 space-y-2 text-sm text-navy/80">
            <li>
              <span className="font-semibold text-primary">١.</span> نزّل القالب واملأه في Excel.
            </li>
            <li>
              <span className="font-semibold text-primary">٢.</span> احفظ الملف بصيغة‏ CSV UTF-8 من
              قائمة «حفظ باسم» في Excel.
            </li>
            <li>
              <span className="font-semibold text-primary">٣.</span> ارفع الملف وراجع النتيجة قبل
              التأكيد.
            </li>
          </ol>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            الأعمدة المدعومة: {importColumns.join(" · ")}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={downloadTemplate}
              className="rounded-full border border-hairline px-5 py-2.5 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
            >
              تنزيل القالب
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={onFile}
              className="text-sm text-navy file:mr-3 file:rounded-full file:border-0 file:bg-sky file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary"
            />
          </div>
          {fileName && (
            <p className="mt-2 text-xs text-muted-foreground">الملف المحدد: {fileName}</p>
          )}

          {preview && (
            <div className="mt-6">
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <span className="rounded-full bg-sky px-3 py-1 text-primary">
                  صالح للاستيراد: {validCount}
                </span>
                {errorCount > 0 && (
                  <span className="rounded-full bg-destructive/10 px-3 py-1 text-destructive">
                    يحتوي أخطاء: {errorCount}
                  </span>
                )}
                {dupCount > 0 && (
                  <span className="rounded-full border border-hairline px-3 py-1 text-muted-foreground">
                    مكرر (سيُتجاهل): {dupCount}
                  </span>
                )}
              </div>

              <div className="mt-4 max-h-80 overflow-auto rounded-2xl border border-hairline">
                <table className="w-full min-w-[44rem] text-start text-sm">
                  <thead className="sticky top-0 bg-mist text-xs">
                    <tr className="text-navy/70">
                      <th className="p-3 text-start font-semibold">#</th>
                      <th className="p-3 text-start font-semibold">الاسم</th>
                      <th className="p-3 text-start font-semibold">الجوال</th>
                      <th className="p-3 text-start font-semibold">الشركة</th>
                      <th className="p-3 text-start font-semibold">الحالة في الملف</th>
                      <th className="p-3 text-start font-semibold">النتيجة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r) => {
                      const bad = r.errors.length > 0;
                      return (
                        <tr
                          key={r.rowNumber}
                          className={cn(
                            "border-t border-hairline",
                            bad && "bg-destructive/5",
                            !bad && r.duplicate && "bg-mist/60",
                          )}
                        >
                          <td className="p-3 text-muted-foreground">{r.rowNumber}</td>
                          <td className="p-3 text-navy">{r.name || "—"}</td>
                          <td dir="ltr" className="p-3 text-start text-navy">
                            {r.phone || "—"}
                          </td>
                          <td className="p-3 text-navy/70">{r.company || "—"}</td>
                          <td className="p-3 text-navy/70">{leadStatusLabel(r.status)}</td>
                          <td className="p-3">
                            {bad ? (
                              <span className="text-xs text-destructive">
                                {r.errors.join(" · ")}
                              </span>
                            ) : r.duplicate ? (
                              <span className="text-xs text-muted-foreground">
                                مكرر — لن يُستورد
                              </span>
                            ) : (
                              <span className="text-xs text-primary">جاهز للمراجعة</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={confirmImport}
                  disabled={importing || validCount === 0}
                  className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                >
                  {importing ? "جارٍ الاستيراد…" : `إرسال ${validCount} سجل للمراجعة`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreview(null);
                    setFileName("");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </div>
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

      <p className="mt-6 text-sm font-semibold text-muted-foreground">
        {filtered.length} من {items.length} عميل
      </p>
      {canViewSalesValue && (
        <p className="mt-1 text-sm font-semibold text-navy">
          إجمالي قيمة المبيعات المعتمدة: {confirmedSalesTotal.toLocaleString("ar-SA")} ر.س
        </p>
      )}

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا يوجد عملاء معتمدون ومُسنَدون مطابقون بعد.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((c) => (
            <li
              key={c.id}
              className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
            >
              <div className="flex flex-wrap items-center gap-3">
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
                  className="rounded-full border border-hairline bg-background px-3 py-1.5 text-xs font-semibold text-navy"
                >
                  {leadStatuses.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (expanded === c.id) return setExpanded(null);
                    setExpanded(c.id);
                    setNoteDraft(c.notes ?? "");
                  }}
                  className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy hover:border-primary hover:text-primary"
                >
                  {expanded === c.id ? "إخفاء" : "التفاصيل"}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    className="rounded-full border border-destructive/40 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/5"
                  >
                    حذف
                  </button>
                )}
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
                      placeholder="سجّل ملخص التواصل والخطوة التالية"
                      className={cn(field, "mt-1.5 resize-none")}
                    />
                  </label>
                  <div>
                    <button
                      type="button"
                      onClick={() => saveNote(c.id)}
                      disabled={savingNote}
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

      <ReasonDialog
        open={deleteTarget !== null}
        title="حذف بيانات هذا العميل نهائيًا"
        description={`لا يمكن التراجع عن حذف بيانات «${deleteTarget?.name ?? ""}». تُحفظ بيانات الطلب في سجل الإجراءات قبل الحذف.`}
        confirmLabel="تأكيد الحذف"
        destructive
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={deleteCustomer}
      />
    </AdminShell>
  );
}
