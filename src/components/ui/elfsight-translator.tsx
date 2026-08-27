import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { readStoredLanguage, type Language } from "@/lib/i18n";

const PLATFORM_SRC = "https://elfsightcdn.com/platform.js";

/**
 * يحمّل سكربت Elfsight مرة واحدة فقط، وحصرًا عند الحاجة الفعلية للترجمة —
 * لا في تحميل كل صفحة لكل زائر كما كان سابقًا. تحميله عالميًا في __root.tsx
 * كان يمنح منصتهم فرصة اكتشاف/ترجمة الصفحة تلقائيًا من تلقاء نفسها (سلوك
 * تُهيّئه لوحتهم البعيدة ولا نملك عليه تحكمًا من الكود) قبل أي نقرة فعلية من
 * المستخدم — وهذا كان يُنتج تبديل لغة صامتًا. تحميله كسولًا هنا يُغلق هذه
 * الفجوة تمامًا: السكربت غير موجود في الصفحة إطلاقًا حتى نطلبه نحن صراحةً.
 */
function loadElfsightScript() {
  if (document.querySelector(`script[src="${PLATFORM_SRC}"]`)) return;
  const script = document.createElement("script");
  script.src = PLATFORM_SRC;
  script.async = true;
  document.head.appendChild(script);
}

/**
 * محرّك الترجمة الخارجي (Elfsight Website Translator) ما زال هو ما يترجم
 * محتوى الصفحة فعليًا — سكربت platform.js يمسح DOM بحثًا عن هذا الـ class
 * تحديدًا ويُركِّب واجهته بنفسه داخل Shadow Root مفتوح. الـ class نفسه معرّف
 * من Elfsight ويجب أن يبقى كما هو حرفيًا.
 *
 * واجهتهم لم تعد تُعرض للمستخدم إطلاقًا — LanguageSwitcher في
 * navigation.tsx هو الزر الوحيد الظاهر. هذا المكوّن يبقى مركّبًا (فمحرّك
 * الترجمة نفسه لا يعمل بدونه) لكن مخفيًا تمامًا:
 *   - `aria-hidden` + `inert`: غير مرئي وغير قابل للوصول لقارئ الشاشة أو
 *     الكيبورد (لا تبويب إلى عنصر خفي).
 *   - `sr-only`: بلا مساحة بصرية.
 *   - `contain: paint`: يمنع أي جزء من واجهتهم (كقائمة منسدلة داخلية قد
 *     تستخدم position:fixed) من الإفلات بصريًا خارج الحاوية المخفية، أيًا
 *     كانت طريقة تموضعها الداخلية — نحن لا نتحكم في تلك التفاصيل ولا نريد
 *     الاعتماد عليها.
 * selectLanguage المكشوفة عبر ref هي الطريقة الوحيدة لتفعيل لغة، بمحاكاة
 * ضغط المستخدم على زر Elfsight ثم الخيار المطابق داخل الـ Shadow DOM —
 * أدلة الدور (role) هي الاعتماد الوحيد، لأن أصناف Elfsight المولَّدة
 * ديناميكيًا تتغيّر مع كل تحديث لهم.
 */

export type ElfsightTranslatorHandle = {
  selectLanguage: (lang: Language) => void;
};

const EN_OPTION_RE = /english|\ben\b/i;
const AR_OPTION_RE = /العرب|عربي|arabic|\bar\b/i;

function findShadowHost(container: Element): Element | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode() as Element | null;
  while (node) {
    if (node.shadowRoot) return node;
    node = walker.nextNode() as Element | null;
  }
  return null;
}

function clickMatchingOption(root: ShadowRoot, lang: Language): boolean {
  const pattern = lang === "en" ? EN_OPTION_RE : AR_OPTION_RE;
  const options = root.querySelectorAll<HTMLElement>('[role="option"]');
  for (const option of options) {
    if (pattern.test(option.textContent?.trim() ?? "")) {
      option.click();
      return true;
    }
  }
  return false;
}

export const ElfsightTranslator = forwardRef<ElfsightTranslatorHandle, { language: Language }>(
  function ElfsightTranslator({ language }, ref) {
    const hostRef = useRef<HTMLDivElement>(null);
    const shadowRootRef = useRef<ShadowRoot | null>(null);
    const pendingRef = useRef<Language | null>(null);

    const trigger = (lang: Language) => {
      // لا حاجة لتحميل السكربت لعرض العربية إن لم يسبق تحميله أصلًا — الصفحة
      // عربية افتراضيًا من الخادم، فلا شيء لعكسه.
      if (lang === "en") loadElfsightScript();
      const root = shadowRootRef.current;
      if (!root) {
        pendingRef.current = lang;
        return;
      }
      try {
        const button = root.querySelector<HTMLElement>('[role="button"][aria-haspopup="listbox"]');
        button?.click();
        // القائمة تُنشأ/تُحدَّث بعد فتح الزر — إطاران يعطيان Elfsight فرصة لرسمها
        // قبل أن نبحث عن الخيار المطابق.
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            clickMatchingOption(root, lang);
          });
        });
      } catch {
        // فشل التكامل مع واجهة طرف ثالث لا يجب أن يكسر تبديل اللغة الداخلي.
      }
    };

    useImperativeHandle(ref, () => ({ selectLanguage: trigger }), []);

    useEffect(() => {
      const container = hostRef.current;
      if (!container) return;

      // استئناف اختيار إنجليزي محفوظ من زيارة سابقة — امتداد صريح لاختيار
      // المستخدم نفسه، وليس اكتشافًا تلقائيًا من طرف ثالث.
      if (readStoredLanguage() === "en") trigger("en");

      const attach = (root: ShadowRoot) => {
        if (shadowRootRef.current === root) return;
        shadowRootRef.current = root;
        if (pendingRef.current) {
          const lang = pendingRef.current;
          pendingRef.current = null;
          trigger(lang);
        }
      };

      const scan = () => {
        const shadowHost = findShadowHost(container);
        if (shadowHost?.shadowRoot) attach(shadowHost.shadowRoot);
      };

      scan();
      const observer = new MutationObserver(scan);
      observer.observe(container, { childList: true, subtree: true });
      return () => observer.disconnect();
    }, []);

    // دفاع فعّال (لا تبنٍّ): لا نقرأ حالة Elfsight لنجعلها حالتنا (هذا كان
    // سبب التبديل الصامت أصلًا)، لكن إن حاول محرّكهم — من تلقاء نفسه، بعد
    // تحميله لأي سبب — فرض ترجمة تخالف لغة المستخدم الصريحة الحالية، نطلب
    // منه العودة فورًا إلى ما اختاره المستخدم. هذا لا يمنح Elfsight أي تأثير
    // على language في React؛ يمنعه فقط من تثبيت حالة عرض تخالف الاختيار.
    useEffect(() => {
      const el = document.documentElement;
      const oppositeClass = language === "en" ? "translated-rtl" : "translated-ltr";
      const reassert = () => {
        if (el.classList.contains(oppositeClass)) trigger(language);
      };
      const observer = new MutationObserver(reassert);
      observer.observe(el, { attributes: true, attributeFilter: ["class"] });
      return () => observer.disconnect();
      // trigger يُعاد إنشاؤه كل تصيير عمدًا (يقرأ shadowRootRef الحالي)؛ نعتمد
      // فقط على language لإعادة تسجيل المراقب عند تغيّر الاختيار الصريح.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language]);

    return (
      <div ref={hostRef} aria-hidden="true" inert className="sr-only" style={{ contain: "paint" }}>
        <div
          className="elfsight-app-43a05ca8-4b45-4117-952c-eb1565e05d55"
          data-elfsight-app-lazy=""
        />
      </div>
    );
  },
);
