import { describe, expect, it, beforeEach, afterEach } from "bun:test";
import { readStoredLanguage } from "./i18n";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** localStorage وهمي بسيط بالذاكرة — يكفي لاختبار قراءة/كتابة القيمة المخزَّنة. */
function fakeLocalStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => void store.clear(),
  };
}

describe("readStoredLanguage", () => {
  it("defaults to 'ar' when there is no window (SSR)", () => {
    expect(readStoredLanguage()).toBe("ar");
  });

  describe("with a window present", () => {
    const originalWindow = (globalThis as { window?: unknown }).window;

    beforeEach(() => {
      (globalThis as { window?: unknown }).window = {
        localStorage: fakeLocalStorage(),
      };
    });

    afterEach(() => {
      (globalThis as { window?: unknown }).window = originalWindow;
    });

    it("defaults to 'ar' when nothing is stored yet", () => {
      expect(readStoredLanguage()).toBe("ar");
    });

    it("persists an explicit 'en' choice across reads", () => {
      const win = (globalThis as { window: { localStorage: ReturnType<typeof fakeLocalStorage> } })
        .window;
      win.localStorage.setItem("ama-lang", "en");
      expect(readStoredLanguage()).toBe("en");
    });

    it("treats any stored value other than 'en' as Arabic", () => {
      const win = (globalThis as { window: { localStorage: ReturnType<typeof fakeLocalStorage> } })
        .window;
      win.localStorage.setItem("ama-lang", "fr");
      expect(readStoredLanguage()).toBe("ar");
    });
  });
});

describe("Elfsight removal", () => {
  it("the Elfsight translator component file no longer exists", () => {
    const path = join(here, "..", "components", "ui", "elfsight-translator.tsx");
    expect(existsSync(path)).toBe(false);
  });

  it("i18n.tsx source has no reference to the Elfsight CDN", async () => {
    const source = await Bun.file(join(here, "i18n.tsx")).text();
    expect(source).not.toContain("elfsightcdn.com");
    expect(source).not.toContain("translated-ltr");
    expect(source).not.toContain("translated-rtl");
  });
});
