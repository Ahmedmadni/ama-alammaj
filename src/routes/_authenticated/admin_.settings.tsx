import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { PERMISSIONS } from "@/lib/permissions";
import { SETTINGS_FIELDS, type SiteSettingsKey } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

const title = "إعدادات التواصل | AMA BUSINESS SOLUTIONS";

export const Route = createFileRoute("/_authenticated/admin_/settings")({
  head: () => ({ meta: [{ title }, { name: "robots", content: "noindex" }] }),
  component: SettingsPage,
});

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function SettingsPage() {
  const { permissions } = useRouteContext({ from: "/_authenticated" });
  const canManage = permissions.has(PERMISSIONS.settingsManage);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("get_site_settings");
    if (error) toast.error("تعذّر تحميل الإعدادات: " + error.message);
    setValues(
      Object.fromEntries(
        ((data ?? []) as { key: string; value: string }[]).map((r) => [r.key, r.value]),
      ),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(key: SiteSettingsKey) {
    setSavingKey(key);
    const { error } = await supabase.rpc("update_site_setting", {
      _key: key,
      _value: (values[key] ?? "").trim(),
    });
    setSavingKey(null);
    if (error) {
      toast.error("تعذّر الحفظ: " + error.message);
      return;
    }
    toast.success("تم حفظ الإعداد.");
  }

  if (!canManage) {
    return (
      <AdminShell
        title="إعدادات التواصل"
        description="هذه الصفحة متاحة لمن يملك صلاحية إدارة إعدادات النظام."
      >
        <p className="rounded-2xl border border-hairline bg-background p-6 text-sm text-muted-foreground">
          لا تملك صلاحية الوصول إلى إعدادات النظام.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="إعدادات التواصل"
      description="بيانات التواصل وروابط التواصل الاجتماعي التي يقرأها الموقع (الهيدر والفوتر وزر التواصل العائم). التعديل يُطبَّق فور الحفظ."
    >
      {loading ? (
        <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {SETTINGS_FIELDS.map((f) => (
            <li
              key={f.key}
              className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
            >
              <label
                htmlFor={`set-${f.key}`}
                className="mb-1.5 block text-sm font-semibold text-navy"
              >
                {f.label}
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id={`set-${f.key}`}
                  dir={f.key === "phone" || f.key === "whatsapp" ? "ltr" : "rtl"}
                  value={values[f.key] ?? ""}
                  placeholder={f.placeholder}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  className={cn(field, "max-w-md flex-1")}
                />
                <button
                  type="button"
                  onClick={() => save(f.key)}
                  disabled={savingKey === f.key}
                  className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary disabled:opacity-60"
                >
                  {savingKey === f.key ? "جارٍ الحفظ…" : "حفظ"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
