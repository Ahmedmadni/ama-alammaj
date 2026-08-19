import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "@/components/masar/navigation";
import { useLanguage } from "@/lib/i18n";

/**
 * شاشة تحميل تظهر عند أول زيارة للصفحة الرئيسية في كل جلسة (sessionStorage)،
 * وتختفي بعد اكتمال تحميل الصفحة فعليًا — لا بعد مدة ثابتة فقط. مدة دنيا
 * (MIN_VISIBLE_MS) تمنع ومضة سريعة مزعجة إن كان التحميل فوريًا من ذاكرة
 * المتصفح، وحد أقصى احتياطي (SAFETY_MS) يمنع بقاءها معلّقة إن لم يُطلق
 * حدث load لأي سبب. بعد الانطلاق تظهر رسالة ترحيب قبل الاختفاء.
 *
 * لا شيء يُعرض أثناء SSR أو قبل أول mount على العميل — القرار (هل ظهرت من
 * قبل هذه الجلسة؟) لا يمكن معرفته إلا في المتصفح، فتفادي عرضها في التصيير
 * الخادمي يمنع أي تعارض hydration، على حساب أنها لا تظهر أبدًا في الشحنة
 * الأولى من HTML — تُضاف فور useEffect الأول إن كانت هذه الزيارة الأولى.
 */
const SESSION_KEY = "ama-splash-seen";
const MIN_VISIBLE_MS = 1600;
const LAUNCH_MS = 800;
const WELCOME_MS = 900;
const SAFETY_MS = 6000;

type Phase = "ready" | "launch" | "welcome";

export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<Phase>("ready");
  const { t } = useLanguage();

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
        window.setTimeout(() => {
          setPhase("welcome");
          window.setTimeout(() => setVisible(false), WELCOME_MS);
        }, LAUNCH_MS);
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
          className="fixed inset-0 z-[100] grid place-items-center bg-gradient-to-b from-navy via-primary to-secondary"
          role="status"
          aria-live="polite"
          aria-label={t("splashLoading")}
        >
          <div className="flex flex-col items-center gap-8">
            <div className="relative h-52 w-40">
              {/* دخان/شرر الانطلاق — نقاط تتصاعد وتتلاشى فقط أثناء مرحلة الانطلاق */}
              <AnimatePresence>
                {phase === "launch" &&
                  [0, 1, 2, 3, 4].map((i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 0.85, y: 0, x: (i - 2) * 10, scale: 0.6 }}
                      animate={{ opacity: 0, y: 90, scale: 2.4 }}
                      transition={{ duration: 0.7, delay: i * 0.06, ease: "easeOut" }}
                      className="absolute bottom-4 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-primary-foreground/70"
                      aria-hidden
                    />
                  ))}
              </AnimatePresence>

              {/* الصاروخ: كبير وفي الأعلى، اهتزاز خفيف أثناء التجهيز، ثم انطلاق عمودي حاد */}
              <motion.svg
                viewBox="0 0 40 80"
                className="absolute inset-x-0 bottom-0 mx-auto h-52 w-28"
                animate={
                  phase === "ready"
                    ? { y: [0, -6, 0] }
                    : phase === "launch"
                      ? { y: -420, scale: 0.8, opacity: 0 }
                      : { y: -420, scale: 0.8, opacity: 0 }
                }
                transition={
                  phase === "ready"
                    ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" }
                    : { duration: LAUNCH_MS / 1000, ease: [0.5, 0, 0.9, 0.4] }
                }
                aria-hidden
              >
                <path
                  d="M20 2c7 8 9 20 9 34v20l-9 8-9-8V36c0-14 2-26 9-34z"
                  fill="var(--primary-foreground)"
                />
                <circle cx="20" cy="26" r="5" fill="var(--primary)" />
                <path d="M11 46l-7 14 7-4z" fill="var(--secondary)" />
                <path d="M29 46l7 14-7-4z" fill="var(--secondary)" />
                <path d="M15 64h10l-5 10z" fill="var(--growth)" />
              </motion.svg>
            </div>

            {/* شريط تقدّم بصري */}
            <div className="h-1.5 w-48 overflow-hidden rounded-full bg-primary-foreground/20">
              <motion.div
                className="h-full rounded-full bg-primary-foreground"
                initial={{ width: "0%" }}
                animate={{ width: phase === "ready" ? "85%" : "100%" }}
                transition={{ duration: MIN_VISIBLE_MS / 1000, ease: "easeOut" }}
              />
            </div>

            <AnimatePresence mode="wait">
              {phase === "welcome" ? (
                <motion.p
                  key="welcome"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="text-lg font-bold text-primary-foreground"
                >
                  {t("splashWelcome")}
                </motion.p>
              ) : (
                <motion.div key="logo" exit={{ opacity: 0 }}>
                  <Logo tone="light" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
