-- ---------------------------------------------------------------------------
-- RBAC — step 2 of 5: permission layer on top of the existing role system.
--
-- Design note: the project already has app_role + user_roles + has_role(), and
-- dozens of RLS policies depend on has_role(...,'admin'). None of that is
-- rebuilt or dropped here. This migration adds the missing middle layer:
--
--     user  ->  user_roles  ->  role_permissions  ->  permissions
--
-- so a new role can be introduced by granting it permission keys instead of
-- editing every policy. has_role() stays valid; has_permission() is the new,
-- finer-grained check that new policies use.
-- ---------------------------------------------------------------------------

-- 1) Permission catalogue -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.permissions (
  key         text PRIMARY KEY,
  label       text NOT NULL,
  category    text NOT NULL DEFAULT 'general',
  description text
);

-- 2) Role -> permission grants ------------------------------------------------
CREATE TABLE IF NOT EXISTS public.role_permissions (
  role           public.app_role NOT NULL,
  permission_key text NOT NULL REFERENCES public.permissions(key) ON DELETE CASCADE,
  PRIMARY KEY (role, permission_key)
);

-- 3) Authorization check ------------------------------------------------------
-- SECURITY DEFINER so it can read the mapping tables regardless of the calling
-- user's own RLS, exactly like the existing has_role().
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _key text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON rp.role = ur.role
    WHERE ur.user_id = _user_id
      AND rp.permission_key = _key
  );
$$;
REVOKE ALL ON FUNCTION public.has_permission(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text) TO authenticated;

-- Convenience: the permission keys of the *current* user, for the dashboard UI.
-- The UI uses this only to decide what to render; every actual read/write is
-- still enforced by RLS, so a tampered client gains nothing.
CREATE OR REPLACE FUNCTION public.my_permissions()
RETURNS TABLE (permission_key text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT DISTINCT rp.permission_key
  FROM public.user_roles ur
  JOIN public.role_permissions rp ON rp.role = ur.role
  WHERE ur.user_id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.my_permissions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_permissions() TO authenticated;

-- Does the current user belong in the dashboard at all?
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin','manager','employee','marketer','content_editor','accountant','support')
  );
$$;
REVOKE ALL ON FUNCTION public.is_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated;

-- 4) Seed the catalogue -------------------------------------------------------
INSERT INTO public.permissions (key, label, category, description) VALUES
  ('dashboard.access',      'الدخول إلى لوحة التحكم',        'dashboard', 'شرط أساسي لفتح أي صفحة إدارية'),
  ('users.read',            'عرض المستخدمين',                 'users',     'قراءة دليل المستخدمين'),
  ('users.manage',          'إدارة المستخدمين',               'users',     'تعديل بيانات المستخدمين'),
  ('roles.read',            'عرض الأدوار والصلاحيات',         'users',     'الاطلاع على الأدوار وصلاحياتها'),
  ('roles.manage',          'إدارة الأدوار والصلاحيات',       'users',     'منح الأدوار وسحبها وتعديل الصلاحيات'),
  ('requests.read_all',     'عرض جميع الطلبات',               'requests',  'قراءة كل الطلبات بلا قيد الإحالة'),
  ('requests.read_own',     'عرض الطلبات المرتبطة بي',        'requests',  'قراءة الطلبات القادمة من رابط الإحالة الخاص بالمستخدم'),
  ('requests.update',       'تحديث الطلبات',                  'requests',  'تعديل الحالة والملاحظات ومتابعة العميل'),
  ('requests.approve',      'اعتماد الطلبات الجديدة',         'requests',  'اعتماد أو رفض الطلب بعد المراجعة'),
  ('requests.assign',       'إسناد مهام التواصل',             'requests',  'توزيع الطلبات المعتمدة على الموظفين'),
  ('requests.confirm_value','اعتماد قيمة الخدمة',             'requests',  'تأكيد القيمة المالية التي تُحتسب عليها نقاط الإحالة'),
  ('requests.delete',       'حذف الطلبات',                    'requests',  'حذف نهائي مع تسجيل السبب'),
  ('referrals.own',         'رابط الإحالة الخاص',             'referrals', 'امتلاك رابط إحالة ومتابعة نتائجه'),
  ('referrals.read_all',    'عرض جميع الإحالات',              'referrals', 'الاطلاع على إحالات كل المستخدمين'),
  ('referrals.manage',      'إدارة نظام الإحالات',            'referrals', 'تفعيل الإحالة للمستخدمين وإدارة الأكواد'),
  ('points.read_own',       'عرض نقاطي',                      'points',    'قراءة سجل النقاط الخاص بالمستخدم'),
  ('points.read_all',       'عرض نقاط الجميع',                'points',    'قراءة سجل النقاط لكل المستخدمين'),
  ('points.manage',         'إدارة النقاط',                   'points',    'منح النقاط وعكسها وتعديل قواعد الاحتساب'),
  ('content.manage',        'إدارة المحتوى والمقالات',        'content',   'إنشاء وتعديل ونشر المقالات'),
  ('catalog.manage',        'إدارة الخدمات والأعمال',         'content',   'إدارة الخدمات والمشاريع وآراء العملاء'),
  ('settings.manage',       'إدارة إعدادات النظام',           'settings',  'تعديل الإعدادات العامة للنظام')
ON CONFLICT (key) DO UPDATE
  SET label = EXCLUDED.label,
      category = EXCLUDED.category,
      description = EXCLUDED.description;

-- 5) Default grants per role --------------------------------------------------
-- admin: everything in the catalogue, and it stays that way automatically as
-- new permissions are added below by re-running this SELECT-based insert.
INSERT INTO public.role_permissions (role, permission_key)
SELECT 'admin'::public.app_role, key FROM public.permissions
ON CONFLICT DO NOTHING;

-- manager: a supervisor with full visibility and follow-up rights, but NONE of
-- the decisions reserved to the system administrator.
--
-- Listed explicitly rather than as "everything except", because an exclusion
-- list silently hands every future permission to manager the moment it is
-- added to the catalogue — which is exactly how an approval right leaks.
INSERT INTO public.role_permissions (role, permission_key) VALUES
  ('manager','dashboard.access'),
  ('manager','requests.read_all'),
  ('manager','requests.read_own'),
  ('manager','requests.update'),
  ('manager','users.read'),
  ('manager','roles.read'),
  ('manager','referrals.own'),
  ('manager','referrals.read_all'),
  ('manager','points.read_own'),
  ('manager','points.read_all'),
  ('manager','content.manage'),
  ('manager','catalog.manage')
ON CONFLICT DO NOTHING;

-- RESERVED TO admin ONLY — deliberately granted to no other role here:
--   requests.approve · requests.assign · requests.confirm_value
--   requests.delete  · points.manage   · referrals.manage
--   roles.manage     · users.manage    · settings.manage

-- employee: full customer visibility + follow-up work, but no approval,
-- no assignment, and no access to the authorization system.
INSERT INTO public.role_permissions (role, permission_key) VALUES
  ('employee','dashboard.access'),
  ('employee','requests.read_all'),
  ('employee','requests.read_own'),
  ('employee','requests.update'),
  ('employee','referrals.own'),
  ('employee','points.read_own')
ON CONFLICT DO NOTHING;

-- marketer: own referrals only. Deliberately NOT granted requests.read_all.
INSERT INTO public.role_permissions (role, permission_key) VALUES
  ('marketer','dashboard.access'),
  ('marketer','requests.read_own'),
  ('marketer','referrals.own'),
  ('marketer','points.read_own')
ON CONFLICT DO NOTHING;

INSERT INTO public.role_permissions (role, permission_key) VALUES
  ('content_editor','dashboard.access'),
  ('content_editor','content.manage'),
  ('support','dashboard.access'),
  ('support','requests.read_all'),
  ('support','requests.update'),
  ('accountant','dashboard.access'),
  ('accountant','requests.read_all'),
  ('accountant','points.read_all')
ON CONFLICT DO NOTHING;

-- NOTE: 'user' is intentionally granted nothing — a normal user has no
-- dashboard.access and therefore cannot open /admin at all.

-- 6) RLS ----------------------------------------------------------------------
GRANT SELECT ON public.permissions TO authenticated;
GRANT SELECT ON public.role_permissions TO authenticated;
GRANT ALL ON public.permissions TO service_role;
GRANT ALL ON public.role_permissions TO service_role;

ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- Any signed-in staff member may read the catalogue (the dashboard needs it to
-- render). Only roles.manage may change the mapping.
DROP POLICY IF EXISTS "staff read permissions" ON public.permissions;
CREATE POLICY "staff read permissions" ON public.permissions
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "staff read role permissions" ON public.role_permissions;
CREATE POLICY "staff read role permissions" ON public.role_permissions
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "roles manager writes role permissions" ON public.role_permissions;
CREATE POLICY "roles manager writes role permissions" ON public.role_permissions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'roles.manage'));

DROP POLICY IF EXISTS "roles manager revokes role permissions" ON public.role_permissions;
CREATE POLICY "roles manager revokes role permissions" ON public.role_permissions
  FOR DELETE TO authenticated
  USING (public.has_permission(auth.uid(), 'roles.manage'));

GRANT INSERT, DELETE ON public.role_permissions TO authenticated;

-- 7) Tighten role granting ----------------------------------------------------
-- The existing policies allow any admin to grant roles. Keep that behaviour but
-- express it through the permission layer, and keep the existing guard that an
-- admin may not revoke their own admin role (anti-lockout).
DROP POLICY IF EXISTS "admins grant roles" ON public.user_roles;
CREATE POLICY "role managers grant roles"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(auth.uid(), 'roles.manage'));

DROP POLICY IF EXISTS "admins revoke roles" ON public.user_roles;
CREATE POLICY "role managers revoke roles"
  ON public.user_roles FOR DELETE TO authenticated
  USING (
    public.has_permission(auth.uid(), 'roles.manage')
    AND NOT (user_id = auth.uid() AND role = 'admin')
  );

-- Staff with users.read may list role assignments (needed by the team screen).
DROP POLICY IF EXISTS "admins read all roles" ON public.user_roles;
CREATE POLICY "permitted staff read all roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (public.has_permission(auth.uid(), 'roles.read'));
