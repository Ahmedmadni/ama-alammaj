/**
 * مسودة العميل المحتمل — معرّف واحد مشترك بين كل نماذج الموقع.
 *
 * سبب وجود هذا الملف: النموذج المصغّر (SmartLeadForm) ونموذج الطلب الكامل
 * (ServiceRequestForm) يعملان على نفس الزائر. لو استخدم كل منهما معرّفًا
 * خاصًا لأنشأ كل واحد سجلًا منفصلًا في service_requests، فيظهر الزائر
 * الواحد كعميلين. باستخدام نفس المفتاح يبقى سجلًا واحدًا يُحدَّث ويُرقّى
 * إلى طلب مكتمل عند الإرسال.
 *
 * القيمة مجرد معرّف عشوائي بلا أي بيانات شخصية، ويعيش في sessionStorage.
 */
const KEY = "ama-draft-token";

/** يعيد معرّف المسودة الحالي، ويُنشئه عند أول استخدام. */
export function getDraftToken(): string | null {
  if (typeof window === "undefined") return null;
  let token = sessionStorage.getItem(KEY);
  if (!token) {
    token = crypto.randomUUID();
    sessionStorage.setItem(KEY, token);
  }
  return token;
}

/**
 * يبدأ مسودة جديدة بعد إرسال طلب مكتمل، حتى لا تعود أي كتابة لاحقة
 * فتعدّل طلبًا سبق إرساله.
 */
export function rotateDraftToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = crypto.randomUUID();
  sessionStorage.setItem(KEY, token);
  return token;
}

/**
 * كود الإحالة — يُلتقط عند دخول الزائر من /ref/:code ويبقى طوال الجلسة، حتى
 * لو تنقّل بين صفحات الموقع قبل أن يملأ النموذج.
 *
 * لا يُرسَل من المتصفح أي معرّف مستخدم، بل الكود العام فقط؛ وقاعدة البيانات
 * هي التي تحوّله إلى صاحبه عبر دالة SECURITY DEFINER. لذلك لا يستطيع أحد
 * نسب عميل إلى مستخدم يختاره بنفسه.
 */
const REFERRAL_KEY = "ama-referral-code";

export function rememberReferralCode(code: string): void {
  if (typeof window === "undefined") return;
  const clean = code.trim().toUpperCase();
  if (clean) sessionStorage.setItem(REFERRAL_KEY, clean);
}

export function getReferralCode(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(REFERRAL_KEY);
}
