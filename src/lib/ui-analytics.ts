type UiEventPayloads = {
  cta_view: { placement: "closing"; path: string };
  cta_click: { placement: "closing"; path: string; action: "request" | "solutions" };
  smart_journey_select: { situation: string };
  smart_journey_recommendation: { situation: string; service: string };
};

export type UiEventName = keyof UiEventPayloads;

export const ANALYTICS_CONSENT_KEY = "ama:analytics-consent";
export type AnalyticsConsent = "granted" | "denied";

export function readAnalyticsConsent(
  storage: Pick<Storage, "getItem"> | undefined = typeof window === "undefined"
    ? undefined
    : window.localStorage,
): AnalyticsConsent | null {
  try {
    const value = storage?.getItem(ANALYTICS_CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    // بعض أوضاع الخصوصية تمنع localStorage كليًا؛ نعاملها كعدم وجود قرار.
    return null;
  }
}

/**
 * أحداث واجهة غير حساسة فقط. نرسل CustomEvent للتكامل المحلي، ونضيف إلى
 * dataLayer إن كانت أداة القياس قد أنشأتها ووافق الزائر على القياس. يبقى
 * CustomEvent محليًا حتى تستطيع الواجهة العمل واختبار الأحداث دون إرسالها
 * إلى طرف ثالث، وتبقى الدالة no-op آمنة أثناء SSR.
 */
export function trackUiEvent<Name extends UiEventName>(name: Name, context: UiEventPayloads[Name]) {
  if (typeof window === "undefined") return;

  const detail = { name, ...context };
  window.dispatchEvent(new CustomEvent("ama:ui-event", { detail }));

  if (readAnalyticsConsent() === "granted") {
    const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
    dataLayer?.push({ event: name, ...context });
  }
}
