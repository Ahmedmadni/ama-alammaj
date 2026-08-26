import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { brandColors } from "@/lib/brand-colors";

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
    box-sizing: border-box !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    background-color: var(--ama-translator-bg, transparent) !important;
    background-image: none !important;
    border: 1px solid var(--ama-translator-border, rgba(10, 16, 76, 0.16)) !important;
    border-radius: 9999px !important;
    box-shadow: none !important;
    height: 36px !important;
    min-height: 36px !important;
    min-width: 72px !important;
    padding: 6px 12px !important;
    color: var(--ama-translator-color, #0a104c) !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    line-height: 1 !important;
    letter-spacing: -0.01em !important;
    transition: background-color 0.15s ease, border-color 0.15s ease !important;
  }
  [role="button"][aria-haspopup="listbox"]:hover {
    background-color: var(--ama-translator-hover, rgba(90, 114, 138, 0.1)) !important;
    border-color: var(--ama-translator-border-hover, rgba(10, 16, 76, 0.34)) !important;
  }
  [role="button"][aria-haspopup="listbox"]:focus-visible {
    outline: 2px solid var(--ama-translator-outline, #0a104c) !important;
    outline-offset: 2px !important;
  }
  [role="button"][aria-haspopup="listbox"] svg,
  [role="button"][aria-haspopup="listbox"] img {
    max-width: 15px !important;
    max-height: 15px !important;
    flex: 0 0 auto !important;
  }
  [role="button"][aria-haspopup="listbox"] svg {
    color: var(--ama-translator-icon, #0a104c) !important;
  }
  @media (max-width: 640px) {
    [role="button"][aria-haspopup="listbox"] {
      height: 34px !important;
      min-height: 34px !important;
      min-width: 64px !important;
      padding: 5px 10px !important;
      font-size: 12px !important;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    [role="button"][aria-haspopup="listbox"] {
      transition: none !important;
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

export function ElfsightTranslator({ tone = "light" }: { tone?: "light" | "dark" }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const variables =
    tone === "dark"
      ? {
          "--ama-translator-bg": "rgba(255,255,255,0.08)",
          "--ama-translator-hover": "rgba(255,255,255,0.16)",
          "--ama-translator-border": "rgba(255,255,255,0.28)",
          "--ama-translator-border-hover": "rgba(255,255,255,0.5)",
          "--ama-translator-color": "#ffffff",
          "--ama-translator-icon": "#ffffff",
          "--ama-translator-outline": "#ffffff",
        }
      : {
          "--ama-translator-bg": "transparent",
          "--ama-translator-hover": "rgba(90,114,138,0.1)",
          "--ama-translator-border": "rgba(10,16,76,0.16)",
          "--ama-translator-border-hover": "rgba(10,16,76,0.34)",
          "--ama-translator-color": brandColors.navy,
          "--ama-translator-icon": brandColors.navy,
          "--ama-translator-outline": brandColors.navy,
        };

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
    <div
      ref={hostRef}
      style={variables as CSSProperties}
      className={cn(
        "flex h-10 items-start overflow-hidden rounded-full transition-opacity",
        tone === "dark" ? "text-primary-foreground" : "text-navy",
      )}
      title="تغيير اللغة / Change language"
    >
      <div
        className="elfsight-app-43a05ca8-4b45-4117-952c-eb1565e05d55"
        data-elfsight-app-lazy=""
      />
    </div>
  );
}
