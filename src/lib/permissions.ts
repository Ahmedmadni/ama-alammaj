import { supabase } from "@/integrations/supabase/client";

/**
 * صلاحيات لوحة التحكم — مرآة لجدول public.permissions في قاعدة البيانات.
 *
 * هذه القائمة تُستخدم لبناء الواجهة فقط (ما الذي يُعرض للمستخدم). القرار
 * الأمني الحقيقي يقع دائمًا في قاعدة البيانات عبر has_permission() وسياسات
 * RLS، فحتى لو عُدّل هذا الملف في المتصفح لن يحصل المستخدم على أي بيانات
 * إضافية: الاستعلام نفسه يعود فارغًا.
 */
export const PERMISSIONS = {
  dashboardAccess: "dashboard.access",
  usersRead: "users.read",
  usersManage: "users.manage",
  rolesRead: "roles.read",
  rolesManage: "roles.manage",
  requestsReadAll: "requests.read_all",
  requestsReadOwn: "requests.read_own",
  requestsUpdate: "requests.update",
  requestsApprove: "requests.approve",
  requestsAssign: "requests.assign",
  requestsConfirmValue: "requests.confirm_value",
  requestsDelete: "requests.delete",
  referralsOwn: "referrals.own",
  referralsReadAll: "referrals.read_all",
  referralsManage: "referrals.manage",
  pointsReadOwn: "points.read_own",
  pointsReadAll: "points.read_all",
  pointsManage: "points.manage",
  contentManage: "content.manage",
  catalogManage: "catalog.manage",
  settingsManage: "settings.manage",
  communicationsRead: "communications.read",
  communicationsSend: "communications.send",
  communicationsManage: "communications.manage",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** الأدوار المعرّفة في enum app_role. 'user' ليس دورًا إداريًا. */
export const ROLE_LABELS: Record<string, string> = {
  admin: "مدير النظام",
  manager: "مدير",
  employee: "موظف",
  marketer: "مسوّق",
  content_editor: "محرّر محتوى",
  accountant: "محاسب",
  support: "دعم",
  user: "مستخدم عادي",
};

export const STAFF_ROLES = [
  "admin",
  "manager",
  "employee",
  "marketer",
  "content_editor",
  "accountant",
  "support",
] as const;

export const roleLabel = (role: string) => ROLE_LABELS[role] ?? role;

/** هل هذا الدور يمنح صاحبه مكانًا في لوحة التحكم أصلًا؟ */
export const isStaffRole = (role: string) => (STAFF_ROLES as readonly string[]).includes(role);

/**
 * صلاحيات المستخدم الحالي، مقروءة من الخادم عبر my_permissions().
 * تُقرأ مرة واحدة عند دخول اللوحة وتُمرَّر عبر سياق المسار.
 */
export async function fetchMyPermissions(): Promise<Set<string>> {
  const { data, error } = await supabase.rpc("my_permissions");
  if (!error && data) {
    return new Set((data as { permission_key: string }[]).map((r) => r.permission_key));
  }

  // احتياطي ضد قفل اللوحة: لو نُشر هذا الكود قبل تطبيق ترحيلات الصلاحيات،
  // فإن my_permissions() غير موجودة بعد، وإرجاع مجموعة فارغة يعني طرد كل
  // المستخدمين — بمن فيهم مدير النظام — خارج اللوحة.
  //
  // في هذه الحالة وحدها نعود إلى الفحص القديم has_role('admin')، وهو فحص
  // يجري في قاعدة البيانات أيضًا لا في المتصفح، ونمنح صلاحيات المدير
  // الكاملة. هذا ليس تخفيفًا أمنيًا: كل جدول محمي بسياسات RLS الخاصة به،
  // ومن ليس مديرًا لا يقرأ شيئًا إضافيًا حتى لو تجاوز هذا الحارس.
  try {
    const { data: user } = await supabase.auth.getUser();
    const uid = user.user?.id;
    if (!uid) return new Set();
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: uid, _role: "admin" });
    if (isAdmin === true) return new Set(Object.values(PERMISSIONS));
  } catch {
    // لا شيء — نعود بمجموعة فارغة أدناه.
  }
  return new Set();
}

export const can = (perms: Set<string>, key: PermissionKey) => perms.has(key);

/** رصيد النقاط الحالي لمستخدم — يُحسب من السجل في قاعدة البيانات لا من عمود مخزَّن. */
export async function fetchPointsBalance(userId: string): Promise<number> {
  const { data, error } = await supabase.rpc("points_balance", { _user_id: userId });
  if (error || data === null) return 0;
  return Number(data) || 0;
}
