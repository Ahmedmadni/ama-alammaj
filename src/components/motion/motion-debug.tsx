import { useEffect, useState } from "react";

/**
 * وضع مراجعة محلي يُفعّل بإضافة ?motion-debug=1. لا يُرسم في الإنتاج، ولا
 * يغيّر القياسات؛ يضيف حدودًا وتسميات تساعد على اكتشاف انفلات sticky مبكرًا.
 */
export function MotionDebug() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const active = new URLSearchParams(window.location.search).get("motion-debug") === "1";
    setEnabled(active);
    if (active) document.documentElement.dataset['motionDebug'] = "true";
    return () => {
      delete document.documentElement.dataset['motionDebug'];
    };
  }, []);

  if (!enabled) return null;
  return (
    <aside className="pointer-events-none fixed bottom-3 left-3 z-[100] rounded-xl bg-navy/90 px-3 py-2 font-mono text-[10px] leading-relaxed text-primary-foreground shadow-lift backdrop-blur">
      MOTION DEBUG
      <br />
      أخضر: sticky مفعّل · برتقالي: تدفق طبيعي
    </aside>
  );
}
