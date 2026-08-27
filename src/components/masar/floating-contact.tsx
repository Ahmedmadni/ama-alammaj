import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/lib/site-settings";

/**
 * يرفع الزر العائم فوق حافة <footer> العلوية بمسافة أمان بمجرد دخول الفوتر
 * الشاشة، حتى لا يتداخل مع دعوته للعمل أو أيقونات التواصل بداخله — بصرف
 * النظر عن طول أي صفحة أو ترتيب عناصر الفوتر الداخلي (لا حاجة لمعرفة تلك
 * التفاصيل هنا). خارج نطاق الفوتر يعود للمسافة الافتراضية من أسفل الشاشة.
 */
function useFooterClearance() {
  const [bottom, setBottom] = useState(20);

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;

    const SAFE_GAP = 20;
    const DEFAULT_BOTTOM = 20;

    const update = () => {
      const rect = footer.getBoundingClientRect();
      if (rect.top < window.innerHeight) {
        setBottom(Math.max(DEFAULT_BOTTOM, window.innerHeight - rect.top + SAFE_GAP));
      } else {
        setBottom(DEFAULT_BOTTOM);
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return bottom;
}

/** أزرار تواصل عائمة (واتساب وبريد) تظهر في كل الصفحات. الأرقام تُقرأ من
 *  إعدادات الموقع القابلة للتحرير من لوحة التحكم. */
export function FloatingContact() {
  const [open, setOpen] = useState(false);
  const settings = useSiteSettings();
  const bottom = useFooterClearance();

  return (
    <div
      style={{ bottom }}
      className="fixed end-5 z-50 flex flex-col items-end gap-3 transition-[bottom] duration-200 ease-out motion-reduce:transition-none print:hidden"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-3"
          >
            <a
              href={`https://wa.me/${settings.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="تواصل عبر واتساب"
              className="flex items-center gap-2 rounded-full bg-whatsapp px-4 py-3 text-sm font-semibold text-whatsapp-foreground shadow-lift transition-transform hover:-translate-y-0.5 motion-safe:hover:scale-[1.03]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 004.76 1.21h.01c5.46 0 9.91-4.45 9.91-9.92C21.96 6.45 17.5 2 12.04 2zm5.8 14.14c-.24.68-1.4 1.3-1.94 1.34-.5.05-.98.23-3.3-.69-2.77-1.09-4.53-3.92-4.67-4.1-.14-.18-1.12-1.49-1.12-2.84s.71-2.02.96-2.29c.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.48.24.57.8 1.97.87 2.11.07.14.12.31.02.5-.1.18-.15.3-.29.46-.14.16-.3.36-.43.49-.14.14-.29.29-.13.57.17.27.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.29 1.41.28.14.44.12.6-.07.17-.2.7-.81.88-1.09.18-.27.36-.23.61-.14.25.09 1.6.75 1.87.89.27.14.45.2.52.32.07.11.07.66-.17 1.34z" />
              </svg>
              واتساب
            </a>
            <a
              href={`mailto:${settings.email}`}
              aria-label="تواصل عبر البريد الإلكتروني"
              className="flex items-center gap-2 rounded-full bg-navy px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lift transition-transform hover:-translate-y-0.5"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden
              >
                <path d="M3 6h18v12H3zM3 7l9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              البريد
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <Link
        to="/request"
        aria-label="طلب خدمة"
        className="flex items-center gap-2 rounded-full bg-navy px-5 py-3 text-sm font-bold text-primary-foreground shadow-lift ring-2 ring-primary-foreground/40 transition-transform hover:-translate-y-0.5 hover:ring-primary-foreground/60"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden
        >
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
        طلب خدمة
      </Link>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? "إغلاق خيارات التواصل" : "فتح خيارات التواصل"}
        className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lift transition-transform hover:scale-105"
      >
        <motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.18 }}>
          {open ? (
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </motion.span>
      </button>
    </div>
  );
}
