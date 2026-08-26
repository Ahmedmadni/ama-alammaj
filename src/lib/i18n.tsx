import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * نظام تدويل بسيط (بلا مكتبة خارجية): سياق لغة + قاموس نصوص ثابتة + دالة
 * ترجمة. يُحفظ الاختيار في localStorage ويُطبَّق على <html lang/dir> فور
 * التغيير.
 *
 * النطاق الحالي مقصود وضيّق: يغطي الهيدر والتنقّل وشاشة التحميل ومبدّل
 * اللغة نفسه فقط — الملفات المستهدفة في هذه المهمة. محتوى الصفحات الأخرى
 * (نصوص تسويقية ثابتة في كل مسار) ومحتوى قاعدة البيانات (الخدمات، آراء
 * العملاء، المقالات) يبقيان عربيَّين حتى تُنجَز ترجمتهما في مهمة لاحقة —
 * الأخير تحديدًا يتطلب migration لإضافة أعمدة ترجمة، وهو خارج هذه المهمة
 * صراحةً.
 */

export type Language = "ar" | "en";

const STORAGE_KEY = "ama-lang";

const dict = {
  home: { ar: "الرئيسية", en: "Home" },
  dashboard: { ar: "لوحة التحكم", en: "Dashboard" },
  menu: { ar: "القائمة", en: "Menu" },
  email: { ar: "البريد الإلكتروني", en: "Email" },
  phone: { ar: "الهاتف", en: "Phone" },
  whatsapp: { ar: "واتساب", en: "WhatsApp" },
  language: { ar: "اللغة", en: "Language" },
  changeLanguage: { ar: "تغيير اللغة", en: "Change language" },
  arabic: { ar: "العربية", en: "Arabic" },
  english: { ar: "الإنجليزية", en: "English" },
  splashLoading: { ar: "جارٍ تحميل الموقع", en: "Loading the site" },
  splashWelcome: { ar: "انطلاق نحو النجاح", en: "Launching Toward Success" },
  requestService: { ar: "طلب خدمة", en: "Request Service" },
} as const;

export type TranslationKey = keyof typeof dict;

type LanguageContextValue = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "en" ? "en" : "ar";
}

/**
 * أداة الترجمة الخارجية (Elfsight/Google) لا تعدّل سمة dir، بل تضيف
 * class="translated-ltr" أو "translated-rtl" على <html> وتغيّر lang. نقرأ
 * هذه العلامات لنعرف اللغة المعروضة فعليًا ونقلب الاتجاه بأنفسنا.
 */
function detectTranslatedLanguage(): Language | null {
  const el = document.documentElement;
  if (el.classList.contains("translated-ltr")) return "en";
  if (el.classList.contains("translated-rtl")) return "ar";
  const lang = el.lang?.toLowerCase() ?? "";
  if (lang.startsWith("ar")) return "ar";
  if (lang) return "en";
  return null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ar");

  // القيمة المخزَّنة تُقرأ بعد mount فقط، لتطابق الشحنة الأولى من SSR
  // (عربية دائمًا) وتفادي أي تعارض hydration.
  useEffect(() => {
    setLanguageState(detectTranslatedLanguage() ?? readStoredLanguage());

    const el = document.documentElement;
    const observer = new MutationObserver(() => {
      const detected = detectTranslatedLanguage();
      if (detected) setLanguageState((prev) => (prev === detected ? prev : detected));
    });
    observer.observe(el, { attributes: true, attributeFilter: ["class", "lang"] });
    return () => observer.disconnect();
  }, []);

  // الاتجاه دائمًا تابع للغة المعروضة. لا نلمس سمة lang حين تكون أداة
  // الترجمة هي من ضبطتها، حتى لا ندخل في حلقة مع محرّك الترجمة.
  useEffect(() => {
    const el = document.documentElement;
    el.dir = language === "ar" ? "rtl" : "ltr";
    const translatorActive =
      el.classList.contains("translated-ltr") || el.classList.contains("translated-rtl");
    if (!translatorActive) el.lang = language;
  }, [language]);

  function setLanguage(lang: Language) {
    setLanguageState(lang);
    window.localStorage.setItem(STORAGE_KEY, lang);
  }

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => dict[key][language],
    }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
