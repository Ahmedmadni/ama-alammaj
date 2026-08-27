/**
 * وجهة ما بعد المصادقة، وحماية معامل `next` من إعادة التوجيه الخارجي.
 *
 * دوال خالصة بلا اعتماد على المتصفح حتى تبقى قابلة للاختبار مباشرة، ولأن
 * قرار الوجهة أمني: مستخدم عام لا يُرسَل إلى لوحة التحكم، ومعامل `next`
 * لا يُقبل إلا إن كان مسارًا داخليًا في هذا التطبيق.
 */

/** الصفحة العامة — وجهة أي حساب لا يملك صلاحية دخول اللوحة. */
export const PUBLIC_HOME = "/";

/** لوحة التحكم — لا تُستخدم إلا مع صلاحية dashboard.access المقروءة من القاعدة. */
export const ADMIN_HOME = "/admin";

/** هل المسار داخل منطقة لوحة التحكم؟ */
export function isAdminPath(path: string): boolean {
  return path === ADMIN_HOME || /^\/admin[/?#]/.test(path);
}

/**
 * يقبل مسارات داخلية فقط.
 *
 * الفحص القديم كان `startsWith("/")` وحده، وهو يمرّر `//evil.example`
 * و`/\evil.example` — يعاملهما المتصفح كعنوان مطلق إلى أصل آخر (المتصفحات
 * تُطبّع الشرطة العكسية إلى شرطة عادية)، فينتج عنه إعادة توجيه مفتوحة.
 * كما تُرفض محارف التحكم لأنها تُستخدم لتهريب مخطط (scheme) عبر فحوص ساذجة.
 */
export function sanitizeNext(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  if (!value) return undefined;

  // مسار جذري فقط.
  if (!value.startsWith("/")) return undefined;

  // `//host` و`/\host` — إعادة توجيه خارجية متنكّرة في صورة مسار.
  if (/^\/[/\\]/.test(value)) return undefined;

  // محارف تحكم (بما فيها السطر الجديد والمسافة الرأسية) تُستخدم للتهريب.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return undefined;

  // العودة إلى /auth نفسها تُنتج حلقة إعادة توجيه.
  if (value === "/auth" || /^\/auth[/?#]/.test(value)) return undefined;

  return value;
}

/**
 * الوجهة بعد نجاح المصادقة.
 *
 * `canAccessDashboard` يجب أن يأتي من قراءة الصلاحيات من قاعدة البيانات
 * (my_permissions) لا من أي استنتاج في المتصفح — لا من نطاق البريد ولا من
 * أي بيانات يتحكم بها المستخدم.
 */
export function resolvePostAuthDestination(opts: {
  next?: string | undefined;
  canAccessDashboard: boolean;
}): string {
  const safe = sanitizeNext(opts.next);
  if (safe) {
    // مسار إداري لحساب لا يملك الصلاحية: الحارس سيطرده على أي حال، لكن
    // توجيهه مباشرة إلى الصفحة العامة يتجنّب وميض إعادة توجيه بلا فائدة.
    if (isAdminPath(safe) && !opts.canAccessDashboard) return PUBLIC_HOME;
    return safe;
  }
  return opts.canAccessDashboard ? ADMIN_HOME : PUBLIC_HOME;
}

/**
 * توحيد رقم الجوال إلى صيغة E.164.
 *
 * يقبل الأرقام العربية والهندية، والصيغ المحلية (05…) والدولية (00966… / +966…).
 * يعيد undefined إن لم ينتج رقم صالح — فلا يُرسَل إلى مزوّد الرسائل رقم مشوّه.
 */
export function normalizePhone(raw: string, defaultCountryCode = "966"): string | undefined {
  if (typeof raw !== "string") return undefined;

  // أرقام عربية-هندية وفارسية إلى ASCII.
  const ascii = raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .trim();

  if (!ascii) return undefined;

  const hasPlus = ascii.startsWith("+");
  const digitsOnly = ascii.replace(/\D/g, "");
  if (!digitsOnly) return undefined;

  let e164: string;
  if (hasPlus) {
    e164 = `+${digitsOnly}`;
  } else if (digitsOnly.startsWith("00")) {
    e164 = `+${digitsOnly.slice(2)}`;
  } else if (digitsOnly.startsWith("0")) {
    e164 = `+${defaultCountryCode}${digitsOnly.slice(1)}`;
  } else if (digitsOnly.startsWith(defaultCountryCode)) {
    e164 = `+${digitsOnly}`;
  } else {
    e164 = `+${defaultCountryCode}${digitsOnly}`;
  }

  // E.164: رمز دولة لا يبدأ بصفر، وطول إجمالي بين 8 و15 رقمًا.
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : undefined;
}
