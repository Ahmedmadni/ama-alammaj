import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");

const checks = [
  {
    name: "reduced-motion CSS fallback",
    pass: () => read("src/styles.css").includes("prefers-reduced-motion: reduce"),
  },
  {
    name: "keyboard users can bypass repeated navigation",
    pass: () => {
      const root = read("src/routes/__root.tsx");
      const styles = read("src/styles.css");
      return (
        root.includes('href="#main-content"') &&
        root.includes('id="main-content"') &&
        root.includes("tabIndex={-1}") &&
        styles.includes(":focus-visible")
      );
    },
  },
  {
    name: "scroll stories honor reduced motion",
    pass: () => {
      const source = read("src/components/masar/stacked-sections.tsx");
      return source.includes("useReducedMotion") && source.includes("!prefersReducedMotion");
    },
  },
  {
    name: "interactive carousels do not autoplay",
    pass: () => {
      const sources = [
        read("src/components/masar/portfolio.tsx"),
        read("src/components/masar/sections.tsx"),
        read("src/components/masar/testimonials.tsx"),
      ].join("\n");
      return !/autoPlay:\s*true/.test(sources);
    },
  },
  {
    name: "testimonial carousel exposes live position",
    pass: () => {
      const source = read("src/components/masar/testimonials.tsx");
      return source.includes('aria-live="polite"') && source.includes("carousel.activeIndex");
    },
  },
  {
    name: "carousel keyboard controls adapt to RTL and LTR",
    pass: () => {
      const hook = read("src/hooks/use-horizontal-carousel.ts");
      const tests = read("src/lib/carousel-navigation.test.ts");
      return (
        hook.includes("carouselActionForKey") &&
        hook.includes('action === "start" || action === "end"') &&
        tests.includes('describe("carouselActionForKey"')
      );
    },
  },
  {
    name: "challenge ticker has no edge fog overlays",
    pass: () => {
      const source = read("src/components/masar/challenges-ticker.tsx");
      return !source.includes("bg-gradient-to-l") && !source.includes("bg-gradient-to-r");
    },
  },
  {
    name: "sticky cards use measured cover distance",
    pass: () => {
      const source = read("src/components/masar/stacked-sections.tsx");
      const geometry = read("src/lib/sticky-geometry.ts");
      const tests = read("src/lib/sticky-geometry.test.ts");
      return (
        source.includes("coverDistanceRef") &&
        source.includes("ResizeObserver") &&
        source.includes("calculateStickyGeometry") &&
        geometry.includes("wrapperHeight: safeContentHeight + STICKY_PIN_PX + coverDistance") &&
        tests.includes('describe("calculateStickyGeometry"')
      );
    },
  },
  {
    name: "visual QA mode can identify sticky state",
    pass: () => {
      const shell = read("src/components/masar/stacked-sections.tsx");
      const debug = read("src/components/motion/motion-debug.tsx");
      return shell.includes("data-motion-sticky") && debug.includes("motion-debug");
    },
  },
  {
    name: "incoming section paints above sticky card",
    pass: () => read("src/styles.css").includes('[data-motion-sticky="enabled"] + *'),
  },
  {
    name: "language control supports both header tones",
    pass: () => {
      const translator = read("src/components/ui/elfsight-translator.tsx");
      const navigation = read("src/components/masar/navigation.tsx");
      return (
        translator.includes('tone?: "light" | "dark"') &&
        navigation.includes('tone={solidHeader ? "light" : "dark"}')
      );
    },
  },
  {
    name: "approved AMA logo variants are local and dimensioned",
    pass: () => {
      const navigation = read("src/components/masar/navigation.tsx");
      const home = read("src/routes/index.tsx");
      // الشعار الرسمي المعتمد من العميل: رمز للشاشات الصغيرة وقفل أفقي من sm
      // وما فوق، بنسخ لكل درجة خلفية. الحارس يمنع العودة إلى شعار مستضاف
      // خارجيًا أو بلا أبعاد صريحة (مصدر CLS).
      const variants = [
        "public/brand/ama-symbol-navy.png",
        "public/brand/ama-symbol-white.png",
        "public/brand/ama-symbol-slate.png",
        "public/brand/ama-lockup-on-light.png",
        "public/brand/ama-lockup-white.png",
      ];
      const attributes = read(".gitattributes");
      return (
        variants.every((path) => existsSync(resolve(root, path))) &&
        attributes.includes("*.svg text eol=lf diff") &&
        !/src=\{?["'`]https?:/.test(navigation) &&
        navigation.includes("width={1920}") &&
        navigation.includes("height={594}") &&
        navigation.includes("width={1868}") &&
        navigation.includes("height={335}") &&
        navigation.includes('alt="AMA BUSINESS SOLUTIONS"') &&
        home.includes("logo: `${SITE_URL}/brand/ama-lockup-on-light.png`")
      );
    },
  },
  {
    name: "approved AMA palette is tokenized and contrast-tested",
    pass: () => {
      const colors = read("src/lib/brand-colors.ts");
      const tests = read("src/lib/brand-colors.test.ts");
      const styles = read("src/styles.css");
      return (
        colors.includes('navy: "#0A104C"') &&
        colors.includes('slate: "#5A728A"') &&
        colors.includes('white: "#FFFFFF"') &&
        styles.includes("--primary: #0a104c") &&
        styles.includes("--secondary: #5a728a") &&
        tests.includes('describe("approved AMA brand palette"')
      );
    },
  },
  {
    name: "approved contact phone is wired to footer defaults",
    pass: () => {
      const site = read("src/data/site.ts");
      const footer = read("src/components/masar/closing.tsx");
      const migration = read("supabase/migrations/20260825090000_update_contact_phone.sql");
      return (
        site.includes('whatsapp: "966546688003"') &&
        site.includes('phoneDisplay: "+966 54 668 8003"') &&
        footer.includes("tel:${phoneHref}") &&
        footer.includes("mailto:${settings.email}") &&
        migration.includes("'+966 54 668 8003'") &&
        migration.includes("'966546688003'")
      );
    },
  },
  {
    name: "analytics delivery requires explicit visitor consent",
    pass: () => {
      const analytics = read("src/lib/ui-analytics.ts");
      const consent = read("src/components/ui/privacy-consent.tsx");
      const root = read("src/routes/__root.tsx");
      const tests = read("src/lib/ui-analytics.test.ts");
      return (
        analytics.includes('readAnalyticsConsent() === "granted"') &&
        analytics.includes("dataLayer?.push") &&
        consent.includes('choose("denied")') &&
        consent.includes('choose("granted")') &&
        root.includes("<PrivacyConsent />") &&
        tests.includes('describe("readAnalyticsConsent"')
      );
    },
  },
];

let failed = 0;
for (const check of checks) {
  const passed = check.pass();
  console.log(`${passed ? "✓" : "✗"} ${check.name}`);
  if (!passed) failed += 1;
}

if (failed > 0) {
  console.error(`\n${failed} motion guardrail check(s) failed.`);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${checks.length} motion guardrail checks passed.`);
}
