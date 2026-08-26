import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "@tanstack/react-router";
import { SmartLeadForm } from "./smart-lead-form";
import { useLanguage } from "@/lib/i18n";

type WhyUsItem = {
  title: string;
  metric: string;
  description: string;
  benefits: string[];
  keywords: string[];
};

/**
 * لوحة ثنائية الأعمدة تنفتح تحت بند "لماذا AMA" عند النقر عليه: العمود
 * الأيمن نموذج التواصل المصغّر (أول عنصر في DOM يظهر يمينًا تلقائيًا في
 * RTL)، والأيسر محتوى تفصيلي غني بالكلمات المفتاحية لنفس البند — بدل نموذج
 * عام منفصل عن سياقه. النموذج يمر بآلية submit_lead_draft الموجودة نفسها،
 * فيُسجَّل الطلب في service_requests بحقلي service/source الحاليين (بلا
 * حاجة لعمودين جديدين: service يحمل عنوان البند، source="why-us").
 */
export function ServiceDetailWithForm({
  open,
  item,
  situation,
  source,
  step,
}: {
  open: boolean;
  item: WhyUsItem;
  situation: string;
  source: string;
  step: string;
}) {
  const [unlocked, setUnlocked] = useState(false);
  const { language } = useLanguage();
  const isEn = language === "en";

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="grid gap-6 pb-8 lg:grid-cols-2 lg:gap-8">
            {/* العمود الأيمن (أول عنصر في RTL): نموذج التواصل المصغّر */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
              {unlocked ? (
                <div className="rounded-2xl border border-hairline bg-mist p-5 text-sm leading-relaxed text-navy/80">
                  {isEn ? (
                    <>
                      Thanks — we've received your details and the AMA BUSINESS SOLUTIONS team will
                      contact you about "{item.title}".{" "}
                      <Link to="/solutions" className="font-semibold text-primary">
                        Browse suggested services
                      </Link>
                    </>
                  ) : (
                    <>
                      شكرًا لك، وصلتنا بياناتك وسيتواصل معك فريق AMA BUSINESS SOLUTIONS بخصوص «
                      {item.title}».{" "}
                      <Link to="/solutions" className="font-semibold text-primary">
                        استعرض الخدمات المقترحة
                      </Link>
                    </>
                  )}
                </div>
              ) : (
                <SmartLeadForm
                  context={{ situation, service: item.title, source, step }}
                  intro={
                    isEn
                      ? "Enter your details to explore the services that fit your situation"
                      : "أدخل بياناتك لاستكشاف الخدمات المناسبة لوضعك"
                  }
                  ctaLabel={isEn ? "Show suggested services" : "عرض الخدمات المقترحة"}
                  unlocked={unlocked}
                  onUnlock={() => setUnlocked(true)}
                />
              )}
            </motion.div>

            {/* العمود الأيسر: محتوى تفصيلي عن البند */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-hairline bg-background p-5 sm:p-6"
            >
              <h3 className="font-display text-lg font-semibold text-navy sm:text-xl">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-navy/80">{item.description}</p>
              <ul className="mt-4 space-y-2">
                {item.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-navy/80">
                    <span
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-growth"
                      aria-hidden
                    />
                    {b}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {item.keywords.map((k) => (
                  <span
                    key={k}
                    className="rounded-full bg-sky px-3 py-1 text-xs font-semibold text-primary"
                  >
                    {k}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
