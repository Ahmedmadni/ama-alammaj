import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSiteSettings } from "@/lib/site-settings";
import { useLanguage } from "@/lib/i18n";

export const FLOATING_SAFE_GAP = 20;
export const FLOATING_DEFAULT_BOTTOM = 20;

/**
 * أعلى مسافة أسفل مطلوبة لعدم تداخل الزر العائم مع أي حاجز ثابت (fixed)
 * يدخل من أسفل الشاشة — دعوات "طلب خدمة" الفعلية داخل الفوتر
 * (data-floating-contact-barrier="footer-cta") وشريط موافقة الخصوصية معًا،
 * أيًّا منها أعلى حافة (top) داخل نطاق الرؤية يفوز. دالة خالصة قابلة
 * للاختبار مباشرة بلا DOM حقيقي: كل حاجز يُمثَّل بـ top فقط (أو null إن لم
 * يكن ظاهرًا بعد/الآن).
 *
 * ownHeight (ارتفاع المكدّس العائم نفسه) يُستخدم لتقييد الناتج: لا يجوز أن
 * يدفعه أي حاجز فوق الحافة العلوية للشاشة (bottom + ownHeight <=
 * viewportHeight)، بصرف النظر عن ارتفاع/عدد الحواجز أسفله.
 */
export function computeFloatingBottom(
  viewportHeight: number,
  barriers: readonly (number | null)[],
  ownHeight = 0,
): number {
  let next = FLOATING_DEFAULT_BOTTOM;
  for (const top of barriers) {
    if (top !== null && top < viewportHeight) {
      next = Math.max(next, viewportHeight - top + FLOATING_SAFE_GAP);
    }
  }
  const maxBottom = Math.max(FLOATING_DEFAULT_BOTTOM, viewportHeight - ownHeight);
  return Math.min(next, maxBottom);
}

/**
 * يرفع الزر العائم فوق أعلى حاجز ثابت فعلي أسفل الشاشة بمسافة أمان:
 * دعوتا "طلب خدمة" الحقيقيتان داخل الفوتر (لا حافة <footer> كاملة —
 * الفوتر نفسه أطول من الدعوة، فقياس حافته العلوية كان يبالغ في رفع الزر
 * قبل الأوان) وشريط موافقة الخصوصية عند ظهوره؛ خارج نطاق أيٍّ منهما يعود
 * للمسافة الافتراضية من أسفل الشاشة. مُقيَّد أيضًا بارتفاع المكدّس العائم
 * نفسه حتى لا يتجاوز الحافة العلوية للشاشة على الشاشات القصيرة.
 */
function useFloatingClearance(containerRef: React.RefObject<HTMLDivElement | null>, open: boolean) {
  const [bottom, setBottom] = useState(FLOATING_DEFAULT_BOTTOM);

  useEffect(() => {
    const update = () => {
      const ctaTops = Array.from(
        document.querySelectorAll<HTMLElement>('[data-floating-contact-barrier="footer-cta"]'),
      ).map((el) => el.getBoundingClientRect().top);
      const consentBanner = document.getElementById("ama-privacy-consent");
      const consentTop = consentBanner ? consentBanner.getBoundingClientRect().top : null;
      const ownHeight = containerRef.current?.getBoundingClientRect().height ?? 0;
      setBottom(computeFloatingBottom(window.innerHeight, [...ctaTops, consentTop], ownHeight));
    };

    update();
    // شريط الخصوصية يُضاف/يُزال من DOM ديناميكيًا (اختيار الزائر) بلا حدث
    // scroll/resize مصاحب بالضرورة، فمراقب طفرات صغير يُعيد الحساب فور
    // ظهوره أو اختفائه، إضافة إلى معالجات التمرير/تغيير الحجم المعتادة
    // ومراقب تغيّر ارتفاع المكدّس نفسه (يتغيّر عند فتح/إغلاق خيارات التواصل).
    const mutationObserver = new MutationObserver(update);
    mutationObserver.observe(document.body, { childList: true, subtree: false });

    let resizeObserver: ResizeObserver | undefined;
    if (containerRef.current && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(containerRef.current);
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return bottom;
}

/**
 * زر تواصل عائم (واتساب وبريد فقط عند الفتح) يظهر في كل الصفحات العامة.
 * لا يحمل زر "طلب خدمة" دائمًا — تلك الدعوة موجودة بالفعل في الهيدر وصفحات
 * الخدمة والفوتر وروابط الطلب المباشرة، فتكرارها هنا كان يُثقل المكدّس
 * العائم. الأرقام تُقرأ من إعدادات الموقع القابلة للتحرير من لوحة التحكم.
 */
export function FloatingContact() {
  const [open, setOpen] = useState(false);
  const settings = useSiteSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const bottom = useFloatingClearance(containerRef, open);
  const { t, language } = useLanguage();
  const isEn = language === "en";

  return (
    <div
      id="ama-floating-contact"
      ref={containerRef}
      style={{ bottom }}
      // z-[195]: أعلى من شريط موافقة الخصوصية (z-[190] في PrivacyConsent)
      // كخط دفاع أخير — بجانب حساب useFloatingClearance أعلاه الذي يمنع
      // التداخل البصري أصلًا بدل الاعتماد على ترتيب الطبقات وحده.
      className="fixed end-5 z-[195] flex flex-col items-end gap-3 transition-[bottom] duration-200 ease-out motion-reduce:transition-none print:hidden"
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
              aria-label={isEn ? "Contact us on WhatsApp" : "تواصل عبر واتساب"}
              className="flex items-center gap-2 rounded-full bg-whatsapp px-4 py-3 text-sm font-semibold text-whatsapp-foreground shadow-lift transition-transform hover:-translate-y-0.5 motion-safe:hover:scale-[1.03]"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.28-1.38a9.9 9.9 0 004.76 1.21h.01c5.46 0 9.91-4.45 9.91-9.92C21.96 6.45 17.5 2 12.04 2zm5.8 14.14c-.24.68-1.4 1.3-1.94 1.34-.5.05-.98.23-3.3-.69-2.77-1.09-4.53-3.92-4.67-4.1-.14-.18-1.12-1.49-1.12-2.84s.71-2.02.96-2.29c.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.48.24.57.8 1.97.87 2.11.07.14.12.31.02.5-.1.18-.15.3-.29.46-.14.16-.3.36-.43.49-.14.14-.29.29-.13.57.17.27.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.29 1.41.28.14.44.12.6-.07.17-.2.7-.81.88-1.09.18-.27.36-.23.61-.14.25.09 1.6.75 1.87.89.27.14.45.2.52.32.07.11.07.66-.17 1.34z" />
              </svg>
              {t("whatsapp")}
            </a>
            <a
              href={`mailto:${settings.email}`}
              aria-label={isEn ? "Contact us by email" : "تواصل عبر البريد الإلكتروني"}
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
              {t("email")}
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={
          open
            ? isEn
              ? "Close contact options"
              : "إغلاق خيارات التواصل"
            : isEn
              ? "Open contact options"
              : "فتح خيارات التواصل"
        }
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
