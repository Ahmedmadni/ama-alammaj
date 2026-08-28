import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dir;
const source = readFileSync(join(here, "auth.tsx"), "utf-8");

/**
 * صفحة /auth مكوّن مسار متشابك مع Supabase/OAuth/DOM حقيقي، غير قابل للعزل
 * بسهولة في بيئة bun:test بلا DOM. هذه الاختبارات تتحقق من الثوابت المطلوبة
 * مباشرة في المصدر (نمط مطابق لاختبارات غياب Elfsight في i18n.test.ts) بدل
 * تصيير المكوّن فعليًا.
 */
describe("auth.tsx invariants", () => {
  it("defaults the authentication method to phone, not email", () => {
    expect(source).toContain('useState<"email" | "phone">("phone")');
  });

  it("does not render a persistent top signin/signup tablist", () => {
    expect(source).not.toContain('role="tablist"');
  });

  it("shows a bottom create-account link instead", () => {
    expect(source).toContain("Don't have an account?");
    expect(source).toContain("ليس لديك حساب؟");
    expect(source).toContain("setShowCreateAccount(true)");
  });

  it("create account opens a modal dialog, not a route navigation", () => {
    expect(source).toContain("<CreateAccountDialog");
    expect(source).toContain("DialogPrimitive.Root");
  });

  it("sign-in OTP does not implicitly create a new user (shouldCreateUser tied to signup intent)", () => {
    expect(source).toContain("shouldCreateUser: isSignup");
  });

  it("gates post-auth navigation on profile completeness before redirecting", () => {
    const proceedIdx = source.indexOf("proceedAfterAuth = useCallback");
    const goIdx = source.indexOf("goAfterAuth = useCallback");
    expect(proceedIdx).toBeGreaterThan(-1);
    expect(goIdx).toBeGreaterThan(-1);
    const proceedBody = source.slice(proceedIdx, proceedIdx + 700);
    expect(proceedBody).toContain("isProfileComplete(profile)");
    expect(proceedBody).toContain("setNeedsProfile(true)");
    expect(proceedBody).toContain("goAfterAuth()");
  });

  it("the mandatory profile dialog cannot be dismissed without saving", () => {
    const dialogIdx = source.indexOf("function ProfileCompletionDialog");
    const dialogBody = source.slice(dialogIdx, dialogIdx + 1500);
    expect(dialogBody).toContain("onEscapeKeyDown={(e) => e.preventDefault()}");
    expect(dialogBody).toContain("onPointerDownOutside={(e) => e.preventDefault()}");
    expect(dialogBody).not.toContain("DialogPrimitive.Close");
  });

  it("existing users with a complete profile are not interrupted (session-check path also goes through proceedAfterAuth)", () => {
    const mountEffectIdx = source.indexOf("حالة الجلسة عند الفتح");
    const mountEffectBody = source.slice(mountEffectIdx, mountEffectIdx + 2200);
    expect(mountEffectBody).toContain("await proceedAfterAuth();");
  });
});
