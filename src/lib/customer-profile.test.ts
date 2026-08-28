import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isProfileComplete } from "./customer-profile";

const source = readFileSync(join(import.meta.dir, "customer-profile.ts"), "utf-8");

describe("isProfileComplete", () => {
  it("is false for a null profile (no row yet)", () => {
    expect(isProfileComplete(null)).toBe(false);
  });

  it("is false when the name is missing", () => {
    expect(isProfileComplete({ fullName: null, phone: "+966501234567", company: null })).toBe(
      false,
    );
  });

  it("is false when the phone is missing", () => {
    expect(isProfileComplete({ fullName: "أحمد", phone: null, company: null })).toBe(false);
  });

  it("is false when required fields are only whitespace", () => {
    expect(isProfileComplete({ fullName: "   ", phone: "  ", company: null })).toBe(false);
  });

  it("is true once name and phone are both present, company remaining optional", () => {
    expect(isProfileComplete({ fullName: "أحمد", phone: "+966501234567", company: null })).toBe(
      true,
    );
  });
});

/**
 * saveMyCustomerProfile يلمس شبكة/Supabase حقيقية فلا يُختبَر مباشرة هنا
 * (لا محاكاة شبكة في هذا المستودع)؛ هذه الاختبارات تتحقق من ثوابت الأمان
 * المطلوبة في المصدر نفسه: فئات فشل مُصنَّفة فقط، لا نص خام من القاعدة.
 */
describe("saveMyCustomerProfile failure categories (source invariants)", () => {
  it("exposes only typed failure reasons, not raw Supabase/database error text", () => {
    const idx = source.indexOf("export async function saveMyCustomerProfile");
    const body = source.slice(idx);
    expect(body).toContain('"unauthenticated"');
    expect(body).toContain('"network"');
    expect(body).toContain('"unknown"');
    expect(body).not.toContain("error.message");
    expect(body).not.toContain("err.message");
    expect(body).not.toContain("userError.message");
  });

  it("never returns the boolean shape callers used to rely on (typed result only)", () => {
    const idx = source.indexOf("export async function saveMyCustomerProfile");
    const body = source.slice(idx);
    expect(body).toContain("{ ok: true }");
    expect(body).toContain("{ ok: false, reason:");
  });
});
