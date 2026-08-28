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

export async function saveMyCustomerProfile(profile: CustomerProfile): Promise<boolean> {
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return false;

  const { error } = await supabase.from("customer_profiles").upsert({
    user_id: user.id,
    full_name: profile.fullName?.trim() || null,
    phone: profile.phone?.trim() || null,
    company: profile.company?.trim() || null,
  });
  return !error;
}
