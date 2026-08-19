import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/masar/navigation";

/**
 * شاشة تحميل تظهر عند أول زيارة للصفحة الرئيسية في كل جلسة (sessionStorage)،
 * وتختفي بعد اكتمال تحميل الصفحة فعليًا — لا بعد مدة ثابتة فقط. مدة دنيا
 * (MIN_VISIBLE_MS) تمنع ومضة سريعة مزعجة إن كان التحميل فوريًا من ذاكرة
 * المتصفح، وحد أقصى احتياطي (SAFETY_MS) يمنع بقاءها معلّقة إن لم يُطلق
 * حدث load لأي سبب.
 *
 * لا شيء يُعرض أثناء SSR أو قبل أول mount على العميل — القرار (هل ظهرت من
 * قبل هذه الجلسة؟) لا يمكن معرفته إلا في المتصفح، فتفادي عرضها في التصيير
 * الخادمي يمنع أي تعارض hydration، على حساب أنها لا تظهر أبدًا في الشحنة
 * الأولى من HTML — تُضاف فور useEffect الأول إن كانت هذه الزيارة الأولى.
 */
const SESSION_KEY = "ama-splash-seen";
const MIN_VISIBLE_MS = 2200;
const LAUNCH_MS = 700;
const SAFETY_MS = 6000;

type Phase = "ready" | "launch";

export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<Phase>("ready");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(SESSION_KEY)) return;
    sessionStorage.setItem(SESSION_KEY, "1");
    setVisible(true);

    const start = performance.now();
    let done = false;

    const launch = () => {
      if (done) return;
      done = true;
      const elapsed = performance.now() - start;
      const wait = Math.max(0, MIN_VISIBLE_MS - elapsed);
      window.setTimeout(() => {
        setPhase("launch");
        window.setTimeout(() => setVisible(false), LAUNCH_MS);
      }, wait);
    };

    if (document.readyState === "complete") {
      launch();
    } else {
      window.addEventListener("load", launch, { once: true });
    }
    const safety = window.setTimeout(launch, SAFETY_MS);

    return () => {
      window.removeEventListener("load", launch);
      window.clearTimeout(safety);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="fixed inset-0 z-[100] grid place-items-center bg-navy"
          role="status"
          aria-live="polite"
          aria-label="جارٍ تحميل الموقع"
        >
          <div className="flex flex-col items-center gap-10">
            <Logo tone="light" />

            <div className="relative h-32 w-16">
              {/* دخان/شرر الانطلاق — نقاط تتصاعد وتتلاشى فقط أثناء مرحلة الانطلاق */}
              <AnimatePresence>
                {phase === "launch" &&
                  [0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 0.7, y: 0, x: (i - 1) * 6, scale: 1 }}
                      animate={{ opacity: 0, y: 60, scale: 1.8 }}
                      transition={{ duration: 0.6, delay: i * 0.05, ease: "easeOut" }}
                      className="absolute bottom-2 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-secondary/70"
                      aria-hidden
                    />
                  ))}
              </AnimatePresence>

              {/* الصاروخ: اهتزاز خفيف أثناء التجهيز، ثم انطلاق عمودي سريع */}
              <motion.svg
                viewBox="0 0 40 80"
                className="absolute inset-x-0 bottom-0 mx-auto h-32 w-16"
                animate={
                  phase === "ready" ? { y: [0, -5, 0] } : { y: -260, scale: 0.85, opacity: 0 }
                }
                transition={
                  phase === "ready"
                    ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
                    : { duration: LAUNCH_MS / 1000, ease: [0.5, 0, 0.9, 0.4] }
                }
                aria-hidden
              >
                <path
                  d="M20 2c7 8 9 20 9 34v20l-9 8-9-8V36c0-14 2-26 9-34z"
                  fill="var(--primary)"
                />
                <circle cx="20" cy="26" r="5" fill="var(--secondary)" />
                <path d="M11 46l-7 14 7-4z" fill="var(--secondary)" />
                <path d="M29 46l7 14-7-4z" fill="var(--secondary)" />
                <path d="M15 64h10l-5 10z" fill="var(--growth)" />
              </motion.svg>
            </div>

            {/* شريط تقدّم بصري — مدته مطابقة للمدة الدنيا لظهور الشاشة */}
            <div className="h-1 w-40 overflow-hidden rounded-full bg-primary-foreground/15">
              <motion.div
                className="h-full rounded-full bg-secondary"
                initial={{ width: "0%" }}
                animate={{ width: phase === "launch" ? "100%" : "90%" }}
                transition={{ duration: MIN_VISIBLE_MS / 1000, ease: "easeOut" }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
