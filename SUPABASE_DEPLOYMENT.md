# دليل تطبيق الترحيلات على Supabase

هذا الدليل يشرح كيفية تطبيق الترحيلات الستة الخاصة بنظام RBAC والإحالة/النقاط والتحصين
الأمني على قاعدة بيانات Supabase الحقيقية. لم يتم تطبيق أي منها بعد — تُطبَّق يدويًا من قِبل
مالك المشروع عند الجاهزية.

## الترحيلات الستة (بالترتيب الإلزامي)

| #   | الملف                                         | الوصف                                                                                                                                                                                   |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `20260817100000_rbac_role_vocabulary.sql`     | توسيع enum `app_role` بـ 6 أدوار جديدة (manager, employee, marketer, content_editor, accountant, support)                                                                               |
| 2   | `20260817100100_rbac_permissions.sql`         | جداول `permissions` و `role_permissions` + دوال `has_permission()` / `my_permissions()` / `is_staff()` + بذر الصلاحيات الافتراضية                                                       |
| 3   | `20260817100200_referrals_and_assignment.sql` | جدول `staff_profiles` (روابط الإحالة) + أعمدة الإسناد وقيمة الخدمة على `service_requests` + دوال الإحالة والتعيين                                                                       |
| 4   | `20260817100300_points_ledger.sql`            | جدول `points_rules` (القواعد، مبذورة بقيمة 0/غير مفعّلة) + `points_ledger` (سجل النقاط) + دوال المنح/الرصيد                                                                             |
| 5   | `20260817100400_rls_rbac.sql`                 | استبدال سياسات RLS المبنية على admin فقط بسياسات مبنية على الصلاحيات + حراس الأعمدة (triggers) + تحديث `admin_list_users()`                                                             |
| 6   | `20260817110000_security_hardening.sql`       | إصلاحات أمنية: IDOR في `has_role`/`has_permission`/`is_staff`/`points_balance`، حماية `role_permissions` من التصعيد/القفل، منع إدخال سجلات تدقيق مزوّرة، دعم إعادة منح النقاط بعد العكس |

**لماذا هذا الترتيب إلزامي:**

- الترحيل 1 يجب أن يُطبَّق في معاملة (transaction) منفصلة عن أي ترحيل يستخدم القيم الجديدة لـ `app_role` — هذا قيد من PostgreSQL نفسه (لا يمكن استخدام قيمة enum جديدة أُضيفت في نفس المعاملة).
- كل ترحيل لاحق يعتمد على جداول/دوال أنشأها الترحيل الذي قبله (مثال: الترحيل 5 يستخدم `has_permission()` من الترحيل 2 و `staff_profiles` من الترحيل 3).

## خطوات التطبيق

### الخيار أ: عبر Supabase CLI (موصى به)

```bash
# 1) تأكد من الاتصال بالمشروع الصحيح
supabase link --project-ref <PROJECT_REF>

# 2) عاين الترحيلات المعلّقة قبل التطبيق
supabase db diff --linked

# 3) طبّق كل الترحيلات المعلّقة بالترتيب الزمني تلقائيًا
supabase db push
```

`supabase db push` يقرأ الملفات من `supabase/migrations/` ويطبّقها حسب الطابع الزمني في اسم كل
ملف — وهو ما يضمن الترتيب الصحيح تلقائيًا دون تدخل يدوي.

### الخيار ب: يدويًا عبر SQL Editor في لوحة Supabase

إن تعذّر استخدام الـ CLI، الصق محتوى كل ملف في SQL Editor **بالترتيب المذكور أعلاه، ملفًا
تلو الآخر، وانتظر نجاح كل واحد قبل الانتقال للتالي**. لا تدمج أكثر من ملف في تشغيل واحد إذا
كان أحدها هو ملف توسيع الـ enum (رقم 1).

### تحديث رقم التواصل عبر SQL Editor

لتطبيق ترحيل رقم التواصل فقط (`20260825090000_update_contact_phone.sql`)، افتح **SQL
Editor** في مشروع Supabase الصحيح، والصق الأمر التالي وشغّله مرة واحدة. الأمر آمن عند إعادة
التشغيل لأنه يستخدم `ON CONFLICT` لتحديث القيم القائمة بدل إنشاء صفوف مكررة:

```sql
BEGIN;

INSERT INTO public.site_settings (key, value, label)
VALUES
  ('phone', '+966 54 668 8003', 'رقم الجوال'),
  ('whatsapp', '966546688003', 'رقم واتساب (أرقام فقط، مع رمز الدولة)')
ON CONFLICT (key) DO UPDATE
SET
  value = EXCLUDED.value,
  label = EXCLUDED.label,
  updated_at = now();

COMMIT;

SELECT key, value, label, updated_at
FROM public.site_settings
WHERE key IN ('phone', 'whatsapp')
ORDER BY key;
```

يجب أن يعيد الاستعلام الأخير صفين: `phone` بالقيمة `+966 54 668 8003` و`whatsapp`
بالقيمة `966546688003`. لا تستخدم رقم واتساب مسبوقًا بعلامة `+` لأن رابط واتساب يحتاج
الأرقام فقط.

## التحقق بعد التطبيق

نفّذ الاستعلامات التالية للتأكد من أن كل شيء طُبِّق بنجاح:

```sql
-- الأدوار الثمانية موجودة في الـ enum
SELECT unnest(enum_range(NULL::app_role))::text;

-- 21 مفتاح صلاحية مبذور
SELECT count(*) FROM public.permissions;  -- يجب أن يكون 21

-- منح الصلاحيات الافتراضية للأدوار مبذورة
SELECT role, count(*) FROM public.role_permissions GROUP BY role ORDER BY role;

-- قاعدتا نقاط موجودتان (بقيمة 0 وغير مفعّلتين حتى يضبطهما المدير)
SELECT rule_key, value, is_active FROM public.points_rules;

-- حساب المالك (elmadnim@gmail.com) يملك دور admin
SELECT u.email, r.role
FROM auth.users u
JOIN public.user_roles r ON r.user_id = u.id
WHERE lower(u.email) = 'elmadnim@gmail.com';

-- التريغرات الحارسة مفعّلة
SELECT tgname, tgrelid::regclass
FROM pg_trigger
WHERE tgname IN (
  'service_requests_guard_columns',
  'service_requests_guard_insert',
  'role_permissions_guard'
);
```

كل استعلام يجب أن يعيد نتيجة غير فارغة (والعدد المذكور أين وُجد). أي فشل يعني أن أحد
الترحيلات لم يُطبَّق بالكامل — راجع سجل الأخطاء وأعد المحاولة من الترحيل الذي توقف عنده.

## ضبط ما بعد النشر (مطلوب يدويًا، ليس جزءًا من الترحيلات)

الترحيلات تتعمّد ترك النقاط **معطّلة بقيمة صفر** لأن قيمة النقطة ونسبة العمولة قرار عمل لا
يجوز افتراضه. بعد التطبيق:

1. حدّد قيمة كل قاعدة في `points_rules` وفعّلها:
   ```sql
   UPDATE public.points_rules SET value = <القيمة>, is_active = true WHERE rule_key = '<المفتاح>';
   ```
2. راجع `role_permissions` من واجهة "الأدوار والصلاحيات" في `/admin/users` وعدّلها إن لزم —
   البذر الافتراضي محافظ (manager لا يملك صلاحيات admin الحصرية).

## اختبار النظام في الإنتاج

بعد التطبيق والضبط، تحقق يدويًا من:

- تسجيل الدخول بحساب admin → الوصول لكل الأقسام في `/admin`.
- إنشاء مستخدم تجريبي حقيقي (ليس وهميًا) وترقيته إلى `marketer` من `/admin/users` → التأكد
  من ظهور رابط الإحالة وعمله عبر `/ref/<code>`.
- تسجيل طلب عبر رابط الإحالة → التأكد من ظهوره في `/admin/requests` مرتبطًا بالمسوّق الصحيح.
- اعتماد الطلب وتأكيد قيمة الخدمة (admin) → التأكد من عدم منح نقاط طالما القواعد غير مفعّلة،
  ثم تفعيل قاعدة واحدة واختبار المنح فعليًا مرة واحدة.
- محاولة الوصول من حساب `employee`/`marketer` إلى صفحات admin-only (`/admin/users`،
  `/admin/points` بدون `points.read_all`) → التأكد من ظهور رسالة رفض صلاحية وليس بيانات.

## التراجع (Rollback)

لا توجد ترحيلات `down` مكتوبة (Supabase migrations هنا أحادية الاتجاه حسب اصطلاح المشروع).
إذا لزم التراجع بعد التطبيق، يجب كتابة ترحيل تراجع صريح يدويًا — لا تُستخدم أوامر تراجع
تلقائية على قاعدة إنتاج.
