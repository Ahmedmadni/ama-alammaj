import { useEffect, useRef } from "react";

/**
 * نقطة تركيب أداة الترجمة الخارجية (Elfsight Website Translator). سكربت
 * platform.js (يُحمَّل مرة واحدة على مستوى الموقع في __root.tsx) يمسح DOM
 * بحثًا عن هذا الـ class تحديدًا ويُركِّب واجهته بنفسه داخل Shadow Root
 * مفتوح — لا حالة React هنا، والـ class نفسه معرّف من Elfsight ويجب أن
 * يبقى كما هو حرفيًا.
 *
 * الحاوية الخارجية بارتفاع ثابت (h-9) مع overflow-hidden لقصّ سطر
 * "Free Website Translator Widget by Elfsight" الذي يضيفه Elfsight أسفل
 * الزر — هذا تحكّم بصري من جهتنا فقط (لا نعدّل كود الودجت نفسها).
 *
 * لأن الزر الفعلي يُرسم داخل Shadow Root مفتوح، لا تصل إليه أنماط CSS
 * العادية للموقع. الحل: useEffect يبحث عن أول عنصر يملك shadowRoot داخل
 * الحاوية، ويحقن فيه وسم <style> واحدًا (بمعرّف ثابت لمنع التكرار) يستهدف
 * محدِّدات دلالية ثابتة (role/aria-haspopup) بدل أصناف Elfsight المولَّدة
 * ديناميكيًا (تلك تتغيّر مع كل تحديث لهم فلا يُعتمد عليها). مراقب طفرات
 * خارجي (على الحاوية) يكتشف ظهور/إعادة إنشاء عنصر الـ shadow host، ومراقب
 * داخلي (على الـ shadowRoot نفسه) يعيد الحقن إن محا Elfsight محتواه عند
 * إعادة الرسم — كلاهما يُفصَل عند إزالة المكوّن.
 */

const STYLE_ID = "ama-elfsight-translator-style";

const SHADOW_CSS = `
  [role="region"][aria-label="Website language selector"] {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
  }
  [role="button"][aria-haspopup="listbox"] {
    background-color: transparent !important;
    background-image: none !important;
    border: 1px solid rgba(0, 0, 187, 0.18) !important;
    border-radius: 9999px !important;
    box-shadow: none !important;
    height: 33px !important;
    min-height: 33px !important;
    padding: 5px 7px !important;
    color: #111111 !important;
    transition: background-color 0.15s ease, border-color 0.15s ease !important;
  }
  [role="button"][aria-haspopup="listbox"]:hover {
    background-color: rgba(0, 0, 187, 0.06) !important;
  }
  [role="button"][aria-haspopup="listbox"]:focus-visible {
    outline: 2px solid #0000bb !important;
    outline-offset: 2px !important;
  }
  [role="button"][aria-haspopup="listbox"] svg,
  [role="button"][aria-haspopup="listbox"] img {
    max-width: 15px !important;
    max-height: 15px !important;
  }
  @media (max-width: 640px) {
    [role="button"][aria-haspopup="listbox"] {
      height: 31px !important;
      min-height: 31px !important;
      padding: 4px 6px !important;
    }
  }
`;

function ensureStyle(root: ShadowRoot) {
  if (root.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = SHADOW_CSS;
  root.appendChild(style);
}

function findShadowHost(container: Element): Element | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode() as Element | null;
  while (node) {
    if (node.shadowRoot) return node;
    node = walker.nextNode() as Element | null;
  }
  return null;
}

export function ElfsightTranslator() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    let innerObserver: MutationObserver | null = null;
    let attachedRoot: ShadowRoot | null = null;

    const watchShadowRoot = (root: ShadowRoot) => {
      if (attachedRoot === root) return;
      innerObserver?.disconnect();
      attachedRoot = root;
      ensureStyle(root);
      innerObserver = new MutationObserver(() => ensureStyle(root));
      innerObserver.observe(root, { childList: true });
    };

    const scan = () => {
      const shadowHost = findShadowHost(container);
      if (shadowHost?.shadowRoot) watchShadowRoot(shadowHost.shadowRoot);
    };

    scan();

    const outerObserver = new MutationObserver(scan);
    outerObserver.observe(container, { childList: true, subtree: true });

    return () => {
      outerObserver.disconnect();
      innerObserver?.disconnect();
    };
  }, []);

  return (
    <div ref={hostRef} className="flex h-9 items-start overflow-hidden">
      <div
        className="elfsight-app-43a05ca8-4b45-4117-952c-eb1565e05d55"
        data-elfsight-app-lazy=""
      />
    </div>
  );
}
