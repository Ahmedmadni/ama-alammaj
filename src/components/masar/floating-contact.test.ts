import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(join(import.meta.dir, "floating-contact.tsx"), "utf-8");

describe("FloatingContact", () => {
  it("uses a fixed, stable viewport position", () => {
    expect(source).toContain("fixed bottom-5 end-5");
  });

  it("never measures footer geometry or listens to scroll", () => {
    expect(source).not.toContain("getBoundingClientRect");
    expect(source).not.toContain('addEventListener("scroll"');
    expect(source).not.toContain("transition-[bottom]");
    expect(source).not.toContain("footer-cta");
  });

  it("offers WhatsApp and email only — no request-service item", () => {
    expect(source).toContain("wa.me/");
    expect(source).toContain("mailto:");
    expect(source).not.toContain("/request");
  });
});
