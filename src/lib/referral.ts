import { supabase } from "@/integrations/supabase/client";
import { getReferralCode } from "@/lib/lead-draft";

/**
 * يربط المسودة الحالية بصاحب رابط الإحالة، إن كان الزائر قد دخل من /ref/:code.
 *
 * يُستدعى بعد كل حفظ ناجح للمسودة. الدالة في قاعدة البيانات لا تكتب إلا إذا
 * كان الحقل فارغًا (أول إحالة تفوز)، فتكرار الاستدعاء غير ضار ولا يسمح
 * برابط ثانٍ بسرقة عميل نُسب من قبل.
 *
 * الفشل صامت عمدًا: الإحالة بيانات مساعدة ولا يجوز أن تعطّل إرسال الطلب.
 */
export async function attachReferralIfAny(token: string | null): Promise<void> {
  if (!token) return;
  const code = getReferralCode();
  if (!code) return;
  try {
    await supabase.rpc("attach_referral_to_draft", { _token: token, _code: code });
  } catch {
    // لا شيء — الطلب أهم من نسبته.
  }
}

/** الرابط العام الكامل لكود إحالة، لعرضه ونسخه في لوحة المستخدم. */
export const referralUrl = (code: string, origin?: string) =>
  `${origin ?? (typeof window !== "undefined" ? window.location.origin : "")}/ref/${code}`;
