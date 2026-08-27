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

export function readStoredLanguage(): Language {
  if (typeof window === "undefined") return "ar";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "en" ? "en" : "ar";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ar");

  // القيمة المخزَّنة تُقرأ بعد mount فقط، لتطابق الشحنة الأولى من SSR
  // (عربية دائمًا) وتفادي أي تعارض hydration. هذا هو المصدر الوحيد للغة —
  // لا مراقبة لتغيّرات <html class/lang> بعد الآن: كانت أداة الترجمة
  // الخارجية (Elfsight) قادرة على قلب لغة الموقع بأكملها من تلقاء نفسها
  // بمجرد أن تضيف class="translated-ltr/rtl" على <html> (سلوك ترجمة تلقائي
  // من جهتهم لا نتحكم به)، لأن أي observer كان يتبنّى فورًا أي تغيير خارجي
  // على تلك السمات كأنه اختيار المستخدم. اللغة الآن تتغيّر فقط عبر
  // setLanguage الصريحة (نقرة المستخدم، أو استئناف اختيار محفوظ سابقًا).
  useEffect(() => {
    setLanguageState(readStoredLanguage());
  }, []);

  // الاتجاه واللغة المعروضان دائمًا تابعان لحالتنا الصريحة فقط — لا استثناء
  // حين تكون أداة الترجمة نشطة، حتى لا تملك القدرة على تغيير هذه السمات
  // بصمت. محرّك Elfsight يُستدعى الآن فقط عبر ElfsightTranslator بعد اختيار
  // المستخدم أو استئناف لغة محفوظة، فلا تعارض معه.
  useEffect(() => {
    const el = document.documentElement;
    const applied = { dir: language === "ar" ? "rtl" : "ltr", lang: language };
    el.dir = applied.dir;
    el.lang = applied.lang;

    // دفاع فعّال بلا تبنٍّ: أي محاولة خارجية (من Elfsight أو غيره) لتغيير
    // dir/lang بعد هذه اللحظة تُعاد فورًا إلى ما تفرضه حالتنا — بلا قراءة
    // القيمة الخارجية إلى language مطلقًا (هذا بالضبط ما كان يسبب التبديل
    // الصامت سابقًا). النطاق هنا محصور بـ dir/lang فقط؛ استعادة "النسخة
    // المرئية" الفعلية من الترجمة (نص Elfsight نفسه) مسؤولية
    // ElfsightTranslator، لأنها تتطلب التفاعل مع واجهته لا مجرد سمة DOM.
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
