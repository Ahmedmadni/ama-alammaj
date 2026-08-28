import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/**
 * نظام تدويل أصلي بالكامل (بلا أي أداة ترجمة خارجية): سياق لغة + قاموس نصوص
 * ثابتة + دالة ترجمة. يُحفظ الاختيار في localStorage ويُطبَّق على
 * <html lang/dir> فور التغيير — LanguageProvider هو المصدر الوحيد لهذه
 * القيم في كامل الموقع، ولا شيء آخر يملك القدرة على تعديلها.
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
  signIn: { ar: "تسجيل الدخول", en: "Sign in" },
  signOut: { ar: "تسجيل الخروج", en: "Sign out" },
  signedIn: { ar: "تم تسجيل الدخول", en: "Signed in" },
} as const;

export type TranslationKey = keyof typeof dict;

type LanguageContextValue = {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function readStoredLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "en" ? "en" : "ar";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ar");

  // القيمة المخزَّنة تُقرأ بعد mount فقط، لتطابق الشحنة الأولى من SSR
  // (عربية دائمًا) وتفادي أي تعارض hydration. هذا هو المصدر الوحيد للغة في
  // كامل الموقع — تتغيّر فقط عبر setLanguage الصريحة (نقرة المستخدم، أو
  // استئناف اختيار محفوظ سابقًا)، لا عبر مراقبة أي DOM خارجي.
  useEffect(() => {
    setLanguageState(readStoredLanguage());
  }, []);

  // الاتجاه واللغة المعروضان دائمًا تابعان لحالتنا الصريحة فقط — لا يوجد أي
  // كود آخر في الموقع (ولا سكربت خارجي، فلا أداة ترجمة مثبَّتة أصلًا) يملك
  // صلاحية تعديل هاتين السمتين.
  useEffect(() => {
    const el = document.documentElement;
    const applied = { dir: language === "ar" ? "rtl" : "ltr", lang: language };
    el.dir = applied.dir;
    el.lang = applied.lang;

    // دفاع بلا تبنٍّ: أي محاولة خارجية (إضافة متصفح، سكربت طرف ثالث لاحق)
    // لتغيير dir/lang تُعاد فورًا إلى ما تفرضه حالتنا الصريحة — بلا قراءة
    // القيمة الخارجية إلى language مطلقًا، فلا يمكن لأي طرف خارجي أن يقلب
    // اللغة المعروضة صمتًا.
    const observer = new MutationObserver(() => {
      if (el.dir !== applied.dir) el.dir = applied.dir;
      if (el.lang !== applied.lang) el.lang = applied.lang;
    });
    observer.observe(el, { attributes: true, attributeFilter: ["dir", "lang"] });
    return () => observer.disconnect();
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
