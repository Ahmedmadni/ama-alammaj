import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ANALYTICS_CONSENT_KEY,
  readAnalyticsConsent,
  type AnalyticsConsent,
} from "@/lib/ui-analytics";

export function PrivacyConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(readAnalyticsConsent() === null);
  }, []);

  const choose = (consent: AnalyticsConsent) => {
    try {
      window.localStorage.setItem(ANALYTICS_CONSENT_KEY, consent);
    } catch {
      // لا نحجب الموقع إذا منع المتصفح التخزين في وضع خصوصية مشدد.
    }
    window.dispatchEvent(new CustomEvent("ama:analytics-consent", { detail: { consent } }));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <section
      id="ama-privacy-consent"
      role="dialog"
      aria-modal="false"
      aria-labelledby="privacy-consent-title"
      aria-describedby="privacy-consent-description"
      className="fixed inset-x-3 bottom-3 z-[190] mx-auto max-w-3xl rounded-2xl border border-primary-foreground/15 bg-navy p-4 text-primary-foreground shadow-2xl sm:bottom-5 sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h2 id="privacy-consent-title" className="text-sm font-bold">
            خصوصيتك تحت سيطرتك
          </h2>
          <p
            id="privacy-consent-description"
            className="mt-1 text-xs leading-relaxed text-primary-foreground/70"
          >
            نستخدم قياسًا اختياريًا وغير حساس لفهم تفاعل الزوار وتحسين الرحلة. لن تُرسل أحداث
            التحليل قبل موافقتك. يمكنك قراءة{" "}
            <Link to="/privacy" className="font-semibold text-sky underline underline-offset-4">
              سياسة الخصوصية
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose("denied")}
            className="rounded-full border border-primary-foreground/20 px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
          >
            متابعة دون قياس
          </button>
          <button
            type="button"
            onClick={() => choose("granted")}
            className="rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-secondary"
          >
            السماح بالقياس
          </button>
        </div>
      </div>
    </section>
  );
}
