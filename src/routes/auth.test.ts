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
  it("offers email/password authentication without a phone method switcher", () => {
    expect(source).toContain("supabase.auth.signInWithPassword");
    expect(source).toContain("supabase.auth.signUp");
    expect(source).not.toContain('useState<"email" | "phone">');
    expect(source).not.toContain("Authentication method");
  });

  it("does not expose phone OTP authentication UI or handlers", () => {
    expect(source).not.toContain("signInWithOtp");
    expect(source).not.toContain("verifyOtp");
    expect(source).not.toContain("onSendOtp");
    expect(source).not.toContain("onVerifyOtp");
    expect(source).not.toContain("one-time-code");
    expect(source).not.toContain("Send verification code");
  });

  it("keeps the currently configured Google and Microsoft OAuth options", () => {
    expect(source).toContain('onOAuth("google")');
    expect(source).toContain('onOAuth("microsoft")');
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
    const nextFnIdx = source.indexOf("function AuthPage");
    const dialogBody = source.slice(dialogIdx, nextFnIdx);
    expect(dialogBody).toContain("onEscapeKeyDown={(e) => e.preventDefault()}");
    expect(dialogBody).toContain("onPointerDownOutside={(e) => e.preventDefault()}");
    expect(dialogBody).not.toContain("DialogPrimitive.Close");
  });

  it("the mandatory profile dialog offers only one bypass: cancel and sign out (no silent skip)", () => {
    const dialogIdx = source.indexOf("function ProfileCompletionDialog");
    const nextFnIdx = source.indexOf("function AuthPage");
    const dialogBody = source.slice(dialogIdx, nextFnIdx);
    expect(dialogBody).toContain("Cancel and sign out");
    expect(dialogBody).toContain("إلغاء وتسجيل الخروج");
    expect(dialogBody).toContain("onCancel");
    expect(dialogBody).not.toContain("Skip");
  });

  it("cancelling profile completion signs out and returns to the normal sign-in view, never to the post-auth destination", () => {
    const idx = source.indexOf("onCancelProfileCompletion = useCallback");
    expect(idx).toBeGreaterThan(-1);
    const body = source.slice(idx, idx + 400);
    expect(body).toContain("supabase.auth.signOut()");
    expect(body).toContain('setView("signin")');
    expect(body).not.toContain("goAfterAuth()");
  });

  it("prefills the phone field from the authenticated user when available", () => {
    const dialogIdx = source.indexOf("function ProfileCompletionDialog");
    const nextFnIdx = source.indexOf("function AuthPage");
    const dialogBody = source.slice(dialogIdx, nextFnIdx);
    expect(dialogBody).toContain("data.user?.phone");
    expect(dialogBody).toContain("setPhone");
  });

  it("profile save failures are mapped to safe messages, never raw Supabase text", () => {
    const idx = source.indexOf("function profileSaveErrorMessage");
    expect(idx).toBeGreaterThan(-1);
    const body = source.slice(idx, idx + 700);
    expect(body).toContain('"unauthenticated"');
    expect(body).toContain('"network"');
    expect(body).not.toContain("err.message");
    expect(body).not.toContain("error.message");
  });

  it("existing users with a complete profile are not interrupted (session-check path also goes through proceedAfterAuth)", () => {
    const mountEffectIdx = source.indexOf("حالة الجلسة عند الفتح");
    const mountEffectBody = source.slice(mountEffectIdx, mountEffectIdx + 2200);
    expect(mountEffectBody).toContain("await proceedAfterAuth();");
  });
});
