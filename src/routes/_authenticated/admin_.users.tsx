import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useRouteContext } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/masar/admin-shell";
import { PERMISSIONS, STAFF_ROLES, isStaffRole, roleLabel } from "@/lib/permissions";
import { referralUrl } from "@/lib/referral";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

const title = "المستخدمون والصلاحيات | AMA BUSINESS SOLUTIONS";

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
  roles: string[];
  referral_code: string | null;
  referral_enabled: boolean;
};

type Permission = { key: string; label: string; category: string; description: string | null };
type RolePermission = { role: string; permission_key: string };

const field =
  "w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-sm outline-none focus:border-primary";

const tabs = [
  { id: "staff", label: "فريق العمل" },
  { id: "users", label: "المستخدمون العاديون" },
  { id: "roles", label: "الأدوار والصلاحيات" },
] as const;
type TabId = (typeof tabs)[number]["id"];

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("ar-SA") : "لم يسجّل الدخول بعد";

function UsersPage() {
  const { language } = useLanguage();
  const { user: self, permissions } = useRouteContext({ from: "/_authenticated" });
  const [tab, setTab] = useState<TabId>("staff");
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [perms, setPerms] = useState<Permission[]>([]);
  const [grants, setGrants] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const canManageRoles = permissions.has(PERMISSIONS.rolesManage);
  const canManageReferrals = permissions.has(PERMISSIONS.referralsManage);
  const canSeeAllPoints = permissions.has(PERMISSIONS.pointsReadAll);
  const [workload, setWorkload] = useState<Record<string, number>>({});
  const [pointsBalance, setPointsBalance] = useState<Record<string, number>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const [u, p, g] = await Promise.all([
      supabase.rpc("admin_list_users"),
      supabase.from("permissions").select("key, label, category, description"),
      supabase.from("role_permissions").select("role, permission_key"),
    ]);
    if (u.error) toast.error("تعذّر تحميل المستخدمين: " + u.error.message);
    setUsers((u.data ?? []) as DirectoryUser[]);
    setPerms((p.data ?? []) as Permission[]);
    setGrants((g.data ?? []) as RolePermission[]);

    // عبء العمل: عدد الطلبات المُسنَدة حاليًا وغير المغلقة لكل عضو فريق.
    // مصدر واحد للحقيقة: قراءة مباشرة بدل رقم مخزَّن قد يفقد التزامن.
    const closed = new Set(["completed", "closed", "cancelled", "rejected", "not_interested"]);
    const assigned = await supabase
      .from("service_requests")
      .select("assigned_to, status")
      .not("assigned_to", "is", null);
    const w: Record<string, number> = {};
    for (const row of assigned.data ?? []) {
      if (!row.assigned_to || closed.has(row.status)) continue;
      w[row.assigned_to] = (w[row.assigned_to] ?? 0) + 1;
    }
    setWorkload(w);

    if (canSeeAllPoints) {
      const ledger = await supabase.from("points_ledger").select("user_id, points");
      const b: Record<string, number> = {};
      for (const row of ledger.data ?? []) {
        b[row.user_id] = (b[row.user_id] ?? 0) + Number(row.points);
      }
      setPointsBalance(b);
    }

    setLoading(false);
  }, [canSeeAllPoints]);

  useEffect(() => {
    void load();
  }, [load]);

  /** منح دور أو سحبه. الحماية الفعلية في RLS: من لا يملك roles.manage يُرفض طلبه. */
  async function toggleRole(u: DirectoryUser, role: string, grant: boolean) {
    setBusyId(u.user_id);
    const res = grant
      ? await supabase.from("user_roles").insert({ user_id: u.user_id, role: role as never })
      : await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", u.user_id)
          .eq("role", role as never);
    setBusyId(null);
    if (res.error) {
      toast.error("تعذّر تحديث الدور: " + res.error.message);
      return;
    }
    toast.success(grant ? `تم منح دور ${roleLabel(role)}.` : `تم سحب دور ${roleLabel(role)}.`);
    await load();
  }

  async function toggleReferral(u: DirectoryUser) {
    setBusyId(u.user_id);
    const { error } = await supabase.rpc("admin_set_referral_enabled", {
      _user_id: u.user_id,
      _enabled: !u.referral_enabled,
    });
    setBusyId(null);
    if (error) {
      toast.error("تعذّر تحديث الإحالة: " + error.message);
      return;
    }
    toast.success(u.referral_enabled ? "تم إيقاف رابط الإحالة." : "تم تفعيل رابط الإحالة.");
    await load();
  }

  async function demoteStaff(u: DirectoryUser) {
    setBusyId(u.user_id);
    const { error } = await supabase.rpc(
      "admin_demote_staff" as never,
      { _user_id: u.user_id } as never,
    );
    setBusyId(null);
    if (error) {
      toast.error(
        language === "en"
          ? "Couldn't remove this user from staff."
          : "تعذّرت إزالة المستخدم من الموظفين.",
      );
      return;
    }
    toast.success(
      language === "en" ? "User removed from staff." : "تمت إزالة المستخدم من الموظفين.",
    );
    await load();
  }

  const q = search.trim().toLowerCase();
  const match = useCallback(
    (u: DirectoryUser) =>
      !q || u.email.toLowerCase().includes(q) || u.display_name.toLowerCase().includes(q),
    [q],
  );

  const staff = useMemo(
    () => users.filter((u) => u.roles.some(isStaffRole)).filter(match),
    [users, match],
  );
  const plainUsers = useMemo(
    () => users.filter((u) => !u.roles.some(isStaffRole)).filter(match),
    [users, match],
  );

  const permsByCategory = useMemo(() => {
    const map = new Map<string, Permission[]>();
    for (const p of perms) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return [...map.entries()];
  }, [perms]);

  const roleHas = (role: string, key: string) =>
    grants.some((g) => g.role === role && g.permission_key === key);

  async function togglePermission(role: string, key: string, grant: boolean) {
    const res = grant
      ? await supabase.from("role_permissions").insert({ role: role as never, permission_key: key })
      : await supabase
          .from("role_permissions")
          .delete()
          .eq("role", role as never)
          .eq("permission_key", key);
    if (res.error) {
      toast.error("تعذّر تحديث الصلاحية: " + res.error.message);
      return;
    }
    await load();
  }

  return (
    <AdminShell
      title="المستخدمون والصلاحيات"
      description="فصل واضح بين فريق العمل والمستخدمين العاديين. كل صلاحية مطبَّقة في قاعدة البيانات لا في الواجهة."
    >
      <div className="flex flex-wrap gap-2 border-b border-hairline">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              tab === t.id
                ? "border-primary text-primary"
                : "border-transparent text-navy/60 hover:text-navy",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "roles" && (
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="بحث بالاسم أو البريد الإلكتروني"
          className={cn(field, "mt-5 max-w-sm")}
        />
      )}

      {loading ? (
        <p className="mt-6 text-sm text-muted-foreground">جارٍ التحميل…</p>
      ) : tab === "staff" ? (
        <StaffList
          rows={staff}
          selfId={self.id}
          busyId={busyId}
          canManageRoles={canManageRoles}
          canManageReferrals={canManageReferrals}
          canSeeAllPoints={canSeeAllPoints}
          workload={workload}
          pointsBalance={pointsBalance}
          onToggleRole={toggleRole}
          onToggleReferral={toggleReferral}
          onDemote={demoteStaff}
          language={language}
        />
      ) : tab === "users" ? (
        <PlainUserList
          rows={plainUsers}
          busyId={busyId}
          canManageRoles={canManageRoles}
          onPromote={(u, role) => toggleRole(u, role, true)}
        />
      ) : (
        <RolesMatrix
          permsByCategory={permsByCategory}
          roleHas={roleHas}
          canManage={canManageRoles}
          onToggle={togglePermission}
        />
      )}
    </AdminShell>
  );
}

function StaffList({
  rows,
  selfId,
  busyId,
  canManageRoles,
  canManageReferrals,
  canSeeAllPoints,
  workload,
  pointsBalance,
  onToggleRole,
  onToggleReferral,
  onDemote,
  language,
}: {
  rows: DirectoryUser[];
  selfId: string;
  busyId: string | null;
  canManageRoles: boolean;
  canManageReferrals: boolean;
  canSeeAllPoints: boolean;
  workload: Record<string, number>;
  pointsBalance: Record<string, number>;
  onToggleRole: (u: DirectoryUser, role: string, grant: boolean) => void;
  onToggleReferral: (u: DirectoryUser) => void;
  onDemote: (u: DirectoryUser) => void;
  language: "ar" | "en";
}) {
  if (rows.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
        لا يوجد أعضاء في فريق العمل مطابقون للبحث.
      </p>
    );
  }
  return (
    <ul className="mt-5 space-y-3">
      {rows.map((u) => {
        const isSelf = u.user_id === selfId;
        return (
          <li
            key={u.user_id}
            className="rounded-2xl border border-hairline bg-background p-4 shadow-soft"
          >
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-40 flex-1">
                <p className="font-bold text-navy">
                  {u.display_name}
                  {isSelf && <span className="mr-2 text-xs text-muted-foreground">(أنت)</span>}
                </p>
                <p dir="ltr" className="text-xs text-muted-foreground">
                  {u.email}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                آخر دخول: {formatDate(u.last_sign_in_at)}
              </span>
              {(workload[u.user_id] ?? 0) > 0 && (
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-navy/75">
                  {workload[u.user_id]} طلب قيد العمل
                </span>
              )}
              {canSeeAllPoints && (
                <span className="rounded-full bg-sky px-3 py-1 text-xs font-bold text-primary">
                  {(pointsBalance[u.user_id] ?? 0).toLocaleString("ar-SA")} نقطة
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-hairline pt-3">
              {STAFF_ROLES.map((role) => {
                const has = u.roles.includes(role);
                // حارس ضد قفل النظام: لا يسحب المدير دور المدير من نفسه.
                const locked = isSelf && role === "admin" && has;
                return (
                  <button
                    key={role}
                    type="button"
                    disabled={!canManageRoles || busyId === u.user_id || locked}
                    onClick={() => onToggleRole(u, role, !has)}
                    title={locked ? "لا يمكنك سحب دور مدير النظام من حسابك" : undefined}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-40",
                      has
                        ? "border-primary bg-sky text-primary"
                        : "border-hairline text-navy/60 hover:border-primary hover:text-primary",
                    )}
                  >
                    {roleLabel(role)}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-hairline pt-3">
              <span className="text-xs font-semibold text-muted-foreground">رابط الإحالة</span>
              {u.referral_enabled && u.referral_code ? (
                <code dir="ltr" className="rounded-lg bg-mist px-2 py-1 text-xs text-navy">
                  {referralUrl(u.referral_code)}
                </code>
              ) : (
                <span className="text-xs text-muted-foreground">غير مفعّل</span>
              )}
              <button
                type="button"
                disabled={!canManageReferrals || busyId === u.user_id}
                onClick={() => onToggleReferral(u)}
                className="rounded-full border border-hairline px-4 py-1.5 text-xs font-semibold text-navy transition-colors hover:border-primary hover:text-primary disabled:opacity-40"
              >
                {u.referral_enabled ? "إيقاف" : "تفعيل"}
              </button>
              {canManageRoles && !isSelf && (
                <button
                  type="button"
                  disabled={busyId === u.user_id}
                  onClick={() => onDemote(u)}
                  className="ms-auto rounded-full border border-destructive/40 px-4 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/5 disabled:opacity-40"
                >
                  {language === "en" ? "Remove from staff" : "إزالة من الموظفين"}
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PlainUserList({
  rows,
  busyId,
  canManageRoles,
  onPromote,
}: {
  rows: DirectoryUser[];
  busyId: string | null;
  canManageRoles: boolean;
  onPromote: (u: DirectoryUser, role: string) => void;
}) {
  return (
    <>
      <p className="mt-5 rounded-xl border border-hairline bg-mist p-3 text-xs leading-relaxed text-muted-foreground">
        هؤلاء مستخدمون لا يملكون أي صلاحية دخول إلى لوحة التحكم. وجودهم في النظام لا يمنحهم وصولًا
        إداريًا — الدخول يتطلب دورًا صريحًا.
      </p>
      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-hairline bg-background p-8 text-center text-sm text-muted-foreground">
          لا يوجد مستخدمون عاديون مطابقون.
        </p>
      ) : (
        <ul className="mt-4 flex flex-col">
          {rows.map((u) => (
            <li
              key={u.user_id}
              className="flex flex-wrap items-center gap-4 border-b border-hairline py-4 first:border-t"
            >
              <div className="min-w-40 flex-1">
                <p className="font-bold text-navy">{u.display_name}</p>
                <p dir="ltr" className="text-xs text-muted-foreground">
                  {u.email}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                انضم: {formatDate(u.created_at)}
              </span>
              {canManageRoles && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === u.user_id}
                    onClick={() => onPromote(u, "employee")}
                    className="rounded-full border border-hairline px-3 py-1.5 text-xs font-semibold text-navy hover:border-primary hover:text-primary disabled:opacity-40"
                  >
                    ترقية إلى موظف
                  </button>
                  <button
                    type="button"
                    disabled={busyId === u.user_id}
                    onClick={() => onPromote(u, "marketer")}
                    className="rounded-full border border-hairline px-3 py-1.5 text-xs font-semibold text-navy hover:border-primary hover:text-primary disabled:opacity-40"
                  >
                    ترقية إلى مسوّق
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function RolesMatrix({
  permsByCategory,
  roleHas,
  canManage,
  onToggle,
}: {
  permsByCategory: [string, Permission[]][];
  roleHas: (role: string, key: string) => boolean;
  canManage: boolean;
  onToggle: (role: string, key: string, grant: boolean) => void;
}) {
  const [role, setRole] = useState<string>("employee");
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-2">
        {STAFF_ROLES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRole(r)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
              role === r
                ? "border-primary bg-sky text-primary"
                : "border-hairline text-navy/70 hover:border-primary hover:text-primary",
            )}
          >
            {roleLabel(r)}
          </button>
        ))}
      </div>

      {role === "admin" && (
        <p className="mt-4 rounded-xl border border-hairline bg-mist p-3 text-xs text-muted-foreground">
          مدير النظام يملك كل الصلاحيات بحكم التعريف. سحب صلاحية منه هنا ممكن تقنيًا لكنه غير موصى
          به.
        </p>
      )}

      <div className="mt-5 space-y-5">
        {permsByCategory.map(([category, list]) => (
          <section key={category}>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-navy/40">
              {category}
            </h3>
            <ul className="mt-2 space-y-1.5">
              {list.map((p) => {
                const has = roleHas(role, p.key);
                return (
                  <li
                    key={p.key}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-background px-4 py-3"
                  >
                    <div className="min-w-48 flex-1">
                      <p className="text-sm font-semibold text-navy">{p.label}</p>
                      {p.description && (
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {p.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => onToggle(role, p.key, !has)}
                      className={cn(
                        "shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold transition-colors disabled:opacity-40",
                        has
                          ? "border-growth bg-growth/10 text-growth"
                          : "border-hairline text-muted-foreground hover:border-primary hover:text-primary",
                      )}
                    >
                      {has ? "ممنوحة" : "غير ممنوحة"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
