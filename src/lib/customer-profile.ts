import { supabase } from "@/integrations/supabase/client";

/**
 * ملف العميل التعريفي — الحد الأدنى من بيانات الهوية/التواصل المطلوبة بعد
 * أول دخول ناجح لحساب عميل، قبل السماح له بالمتابعة. يعكس نفس الحقول التي
 * يعتبرها المشروع أصلًا "هوية العميل" في service_requests (الاسم والجوال)،
 * لا حقولًا تسويقية مُختلَقة. الاسم الكامل ورقم الجوال مطلوبان؛ اسم المنشأة
 * اختياري.
 */
export type CustomerProfile = {
  fullName: string | null;
  phone: string | null;
  company: string | null;
};

export function isProfileComplete(profile: CustomerProfile | null): boolean {
  if (!profile) return false;
  return Boolean(profile.fullName?.trim()) && Boolean(profile.phone?.trim());
}

export async function fetchMyCustomerProfile(): Promise<CustomerProfile | null> {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return null;

  const { data, error } = await supabase
    .from("customer_profiles")
    .select("full_name, phone, company")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) return null;

  return { fullName: data.full_name, phone: data.phone, company: data.company };
}

/**
 * فئات فشل حفظ الملف التعريفي — لا نص خام من Supabase/قاعدة البيانات يصل
 * أبدًا للواجهة؛ المستدعي يحوّل كل فئة إلى رسالة آمنة ثنائية اللغة خاصة به.
 */
export type SaveProfileFailureReason = "unauthenticated" | "network" | "unknown";

export type SaveProfileResult = { ok: true } | { ok: false; reason: SaveProfileFailureReason };

export async function saveMyCustomerProfile(profile: CustomerProfile): Promise<SaveProfileResult> {
  let user;
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return { ok: false, reason: "unauthenticated" };
    user = userData.user;
  } catch {
    return { ok: false, reason: "network" };
  }

  try {
    const { error } = await supabase.from("customer_profiles").upsert({
      user_id: user.id,
      full_name: profile.fullName?.trim() || null,
      phone: profile.phone?.trim() || null,
      company: profile.company?.trim() || null,
    });
    if (error) return { ok: false, reason: "unknown" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "network" };
  }
}
