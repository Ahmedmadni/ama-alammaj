import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { cn } from "@/lib/utils";

const title = "المستخدمون والصلاحيات | شركة العماج AMA";

export const Route = createFileRoute("/_authenticated/admin_/users")({
  head: () => ({ meta: [{ title }, { name: "robots", content: "noindex" }] }),
  component: UsersPage,
});

type DirectoryUser = {
  user_id: string;
  email: string;
  display_name: string;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin: boolean;
};

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

function UsersPage() {
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.rpc("admin_list_users");
    if (err) setError("تعذّر تحميل المستخدمين: " + err.message);
    setUsers((data ?? []) as DirectoryUser[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setSelfId(data.user?.id ?? null);
      await load();
    })();
  }, [load]);

  async function setAdmin(u: DirectoryUser, makeAdmin: boolean) {
    setBusyId(u.user_id);
    setMsg(null);
    const res = makeAdmin
      ? await supabase.from("user_roles").insert({ user_id: u.user_id, role: "admin" })
      : await supabase.from("user_roles").delete().eq("user_id", u.user_id).eq("role", "admin");
    setBusyId(null);
    if (res.error) return setMsg("تعذّر تحديث الصلاحية: " + res.error.message);
    setMsg(
      makeAdmin
        ? `تم منح صلاحية المسؤول لـ ${u.display_name}.`
        : `تم سحب صلاحية المسؤول من ${u.display_name}.`,
    );
    await load();
  }

  const q = search.trim().toLowerCase();
  const filtered = users.filter(
    (u) => !q || u.email.toLowerCase().includes(q) || u.display_name.toLowerCase().includes(q),
  );

  return (
    <AdminShell
      title="المستخدمون والصلاحيات"
      description="إدارة من يملك صلاحية الوصول إلى لوحة التحكم. الصلاحيات تُطبَّق في قاعدة البيانات، لا في الواجهة."
    >
      {error && (
        <p className="mb-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {msg && (
        <p className="mb-4 rounded-2xl border border-hairline bg-background p-4 text-sm text-primary">
          {msg}
        </p>
      )}

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="بحث بالاسم أو البريد الإلكتروني"
        className={cn(field, "max-w-sm")}
      />

      <p className="mt-6 text-sm font-semibold text-muted-foreground">
        {filtered.length} من {users.length} مستخدم
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : filtered.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا يوجد مستخدمون مطابقون.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col">
          {filtered.map((u) => {
            const isSelf = u.user_id === selfId;
            return (
              <li
                key={u.user_id}
                className="flex flex-wrap items-center gap-4 border-b border-hairline py-4 first:border-t first:border-hairline"
              >
                <div className="min-w-40 flex-1">
                  <p className="font-bold text-navy">
                    {u.display_name}
                    {isSelf && <span className="mr-2 text-xs text-muted-foreground">(أنت)</span>}
                  </p>
                  <p dir="ltr" className="text-xs text-muted-foreground">
                    {u.email}
                  </p>
                </div>

                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold",
                    u.is_admin
                      ? "bg-sky text-primary"
                      : "border border-hairline text-muted-foreground",
                  )}
                >
                  {u.is_admin ? "مسؤول" : "مستخدم"}
                </span>

                <span className="text-xs text-muted-foreground">
                  {u.last_sign_in_at
                    ? `آخر دخول: ${new Date(u.last_sign_in_at).toLocaleDateString("ar-SA")}`
                    : "لم يسجّل الدخول بعد"}
                </span>

                <button
                  type="button"
                  onClick={() => setAdmin(u, !u.is_admin)}
                  disabled={busyId === u.user_id || (isSelf && u.is_admin)}
                  title={isSelf && u.is_admin ? "لا يمكنك سحب صلاحية المسؤول من حسابك" : undefined}
                  className="rounded-full border border-hairline px-4 py-2 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-hairline disabled:hover:text-navy"
                >
                  {busyId === u.user_id
                    ? "جارٍ…"
                    : u.is_admin
                      ? "سحب صلاحية المسؤول"
                      : "منح صلاحية المسؤول"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </AdminShell>
  );
}
