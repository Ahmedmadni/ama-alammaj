type UiEventPayloads = {
  cta_view: { placement: "closing"; path: string };
  cta_click: { placement: "closing"; path: string; action: "request" | "solutions" };
  smart_journey_select: { situation: string };
  smart_journey_recommendation: { situation: string; service: string };
};

export type UiEventName = keyof UiEventPayloads;

/**
 * أحداث واجهة غير حساسة فقط. نرسل CustomEvent للتكامل المحلي، ونضيف إلى
 * dataLayer إن كانت أداة القياس قد أنشأتها. تبقى الدالة no-op آمنة أثناء SSR.
 */
export function trackUiEvent<Name extends UiEventName>(name: Name, context: UiEventPayloads[Name]) {
  if (typeof window === "undefined") return;

  const detail = { name, ...context };
  window.dispatchEvent(new CustomEvent("ama:ui-event", { detail }));

  const dataLayer = (window as Window & { dataLayer?: Array<Record<string, unknown>> }).dataLayer;
  dataLayer?.push({ event: name, ...context });
}
