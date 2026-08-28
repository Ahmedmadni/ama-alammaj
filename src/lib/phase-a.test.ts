import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("remaining Phase A invariants", () => {
  it("uses the taxonomy-aware request RPC once without an obsolete fallback", () => {
    const source = read("src/components/masar/service-request.tsx");
    expect(source.match(/supabase\.rpc\("submit_lead_draft"/g)).toHaveLength(1);
    expect(source).not.toContain("legacyArgs");
    expect(source).not.toContain("isRpcContractMismatch");
    expect(source).toContain("_pillar_slug: form.pillarSlug");
    expect(source).toContain("_service_group_slug: form.groupSlug");
    expect(source).toContain("_sub_service_slug: form.subServiceSlug");
  });

  it("coordinates autosave before submit and preserves safe success/failure behavior", () => {
    const source = read("src/components/masar/service-request.tsx");
    expect(source).toContain("draftCoordinator.current.queueSave");
    expect(source).toContain("draftCoordinator.current.beginSubmission");
    expect(source).toContain("draftCoordinator.current.resumeAutosave");
    expect(source).toContain('console.error("submit_lead_draft failed", submitError)');
    expect(source).toContain("Couldn't send your request, please try again");
    expect(source).toContain("تعذّر إرسال الطلب، حاول مرة أخرى");
    expect(source).toContain('sessionStorage.removeItem("ama-draft-token")');
    expect(source).toContain("setSent(true)");
  });

  it("shows incomplete requests in Review without making approval controls available to them", () => {
    const source = read("src/routes/_authenticated/admin_.review.tsx");
    expect(source).toContain('.in("status", [...REVIEW_STATUSES])');
    expect(source).toContain('r.status === "incomplete"');
    expect(source).toContain('r.status === "new"');
    expect(source).toContain('"Incomplete"');
    expect(source).toContain('"غير مكتمل"');
  });

  it("offers permission-gated assignment and safe staff demotion RPCs", () => {
    const review = read("src/routes/_authenticated/admin_.review.tsx");
    const users = read("src/routes/_authenticated/admin_.users.tsx");
    expect(review).toContain("PERMISSIONS.requestsAssign");
    expect(review).toContain('supabase.rpc("admin_assign_request"');
    expect(users).toContain('"admin_demote_staff" as never');
    expect(users).toContain("Remove from staff");
    expect(users).toContain("إزالة من الموظفين");
  });

  it("requests Google account selection and renders icon-only ordinary-user logout", () => {
    const auth = read("src/routes/auth.tsx");
    const navigation = read("src/components/masar/navigation.tsx");
    expect(auth).toContain('extraParams: { prompt: "select_account" }');
    expect(navigation).toContain("<LogOut");
    const authenticatedControl = navigation.slice(
      navigation.indexOf('if (authState.status === "authenticated")'),
      navigation.indexOf(
        "return (",
        navigation.indexOf('if (authState.status === "authenticated")') + 1,
      ),
    );
    expect(authenticatedControl).not.toContain('t("signedIn")');
    expect(navigation).toContain("await supabase.auth.signOut()");
    expect(navigation).toContain('setAuthState({ status: "guest" })');
  });

  it("makes auth-sensitive routes network-only and rolls the service-worker cache", () => {
    const sw = read("public/sw.js");
    const register = read("src/components/masar/pwa-register.tsx");
    expect(sw).toContain('const VERSION = "v2"');
    expect(sw).toContain('url.pathname === "/auth"');
    expect(sw).toContain('url.pathname.startsWith("/admin/")');
    expect(sw).toContain('fetch(request, { cache: "no-store" })');
    expect(sw).toContain("self.skipWaiting()");
    expect(register).toContain('updateViaCache: "none"');
  });
});
