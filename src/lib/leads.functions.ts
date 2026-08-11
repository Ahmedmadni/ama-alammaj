import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * تحويل بيانات العميل المحتمل إلى Google Sheet — بشكل آمن من جهة الخادم فقط.
 *
 * البنية الآمنة (لا تكشف أي سر في المتصفح):
 *   الموقع → Supabase (INSERT الحالي) ثم استدعاء دالة الخادم هذه (fire-and-forget)
 *   دالة الخادم → Google Apps Script Web App مربوط بنفس الـ Sheet
 *   Google Forms → نفس الـ Sheet (مستقل، لا يتأثر)
 *
 * يُفضَّل مسار Apps Script Web App لأنه لا يتطلب service-account JSON ولا مفاتيح
 * خاصة في الواجهة. عنوان الـ Web App يُخزَّن كسر على الخادم فقط.
 *
 * الأسرار المطلوبة (تُضبط في بيئة الخادم/الناشر — NOT في متغيرات VITE_):
 *   GOOGLE_SHEETS_WEBHOOK_URL    عنوان Apps Script Web App (إلزامي للتفعيل)
 *   GOOGLE_SHEETS_WEBHOOK_TOKEN  رمز تحقق مشترك اختياري يتحقق منه سكربت Apps Script
 *
 * أعمدة الـ Sheet المتوقعة (لتتوافق مع Google Forms أيضًا):
 *   submitted_at | name | company | phone | email | service | message | source
 *
 * إن لم يُضبط GOOGLE_SHEETS_WEBHOOK_URL تعمل الدالة كـ no-op آمن دون أي خطأ،
 * بحيث لا يتأثر إرسال النموذج الحالي إطلاقًا.
 */
const leadSchema = z.object({
  name: z.string().min(1).max(200),
  phone: z.string().min(1).max(50),
  email: z.string().max(200).nullish(),
  company: z.string().max(200).nullish(),
  service: z.string().max(200),
  message: z.string().max(5000).nullish(),
  source: z.string().max(50).default("website"),
});

export type LeadPayload = z.input<typeof leadSchema>;

type ForwardResult = { forwarded: boolean; reason: string };

export const forwardLeadToSheet = createServerFn({ method: "POST" })
  .validator((d: unknown) => leadSchema.parse(d))
  .handler(async ({ data }): Promise<ForwardResult> => {
    const url = process.env["GOOGLE_SHEETS_WEBHOOK_URL"];
    if (!url) return { forwarded: false, reason: "not_configured" };

    const token = process.env["GOOGLE_SHEETS_WEBHOOK_TOKEN"] ?? null;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          submitted_at: new Date().toISOString(),
          name: data.name,
          company: data.company ?? "",
          phone: data.phone,
          email: data.email ?? "",
          service: data.service,
          message: data.message ?? "",
          source: data.source,
          token,
        }),
      });
      return { forwarded: res.ok, reason: res.ok ? "ok" : `http_${res.status}` };
    } catch {
      return { forwarded: false, reason: "network_error" };
    }
  });
