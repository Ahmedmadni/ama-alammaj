import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { contact } from "@/data/site";

/**
 * إعدادات الموقع القابلة للتحرير من لوحة التحكم (بيانات تواصل + روابط تواصل
 * اجتماعي). القراءة عامة عبر get_site_settings()، والقيم الثابتة في الكود
 * تعمل كقيمة احتياطية حتى تُطبَّق الترحيلة أو أثناء أول تحميل — فلا يظهر
 * الموقع فارغًا أبدًا.
 */
export type SiteSettingsKey =
  "phone" | "email" | "whatsapp" | "instagram" | "twitter" | "linkedin" | "youtube";

export type SiteSettings = Record<SiteSettingsKey, string>;

/** القيم الاحتياطية = ما هو مثبَّت اليوم في الكود قبل نقله إلى قاعدة البيانات. */
const DEFAULTS: SiteSettings = {
  phone: contact.phoneDisplay,
  email: contact.email,
  whatsapp: contact.whatsapp,
  instagram: "",
  twitter: "",
  linkedin: "",
  youtube: "",
};

/** أزواج (المفتاح، التسمية) لعرضها وتحريرها في صفحة الإعدادات. */
export const SETTINGS_FIELDS: { key: SiteSettingsKey; label: string; placeholder: string }[] = [
  { key: "phone", label: "رقم الهاتف", placeholder: "+966 5X XXX XXXX" },
  { key: "email", label: "البريد الإلكتروني", placeholder: "info@example.com" },
  { key: "whatsapp", label: "رقم واتساب (أرقام فقط مع رمز الدولة)", placeholder: "9665XXXXXXXX" },
  { key: "instagram", label: "رابط إنستغرام", placeholder: "https://instagram.com/..." },
  { key: "twitter", label: "رابط X (تويتر)", placeholder: "https://x.com/..." },
  { key: "linkedin", label: "رابط لينكدإن", placeholder: "https://linkedin.com/company/..." },
  { key: "youtube", label: "رابط يوتيوب", placeholder: "https://youtube.com/@..." },
];

async function fetchSiteSettings(): Promise<Partial<SiteSettings>> {
  const { data, error } = await supabase.rpc("get_site_settings");
  if (error) throw error;
  const out: Partial<SiteSettings> = {};
  for (const row of data ?? []) {
    // القيم الفارغة في قاعدة البيانات لا تطغى على القيمة الاحتياطية.
    if (row.value) out[row.key as SiteSettingsKey] = row.value;
  }
  return out;
}

/**
 * إعدادات الموقع مدموجة فوق القيم الاحتياطية. صامتة عند الفشل (ترحيلة غير
 * مطبَّقة، انقطاع شبكة) فتعود القيم الثابتة — إعدادات العرض لا يجوز أن تعطّل
 * الصفحة.
 */
export function useSiteSettings(): SiteSettings {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: fetchSiteSettings,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  return { ...DEFAULTS, ...(data ?? {}) };
}
