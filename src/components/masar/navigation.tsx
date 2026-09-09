import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence, useScroll, useSpring } from "motion/react";
import { navAnchors } from "@/data/site";
import { supabase } from "@/integrations/supabase/client";
import { PERMISSIONS, fetchMyPermissions } from "@/lib/permissions";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/masar/language-switcher";
import { cn } from "@/lib/utils";
import { motionDuration, motionEase } from "@/lib/motion-tokens";
import { LayoutDashboard, LogIn, LogOut } from "lucide-react";

/**
 * حالة تسجيل الدخول العامة في الهيدر:
 *  - loading: لم تُحسم بعد (لا شيء يُعرض لتفادي وميض "دخول" ← "لوحة تحكم").
 *  - guest: بلا جلسة — يظهر زر دخول أيقوني.
 *  - authorized: جلسة + صلاحية dashboard.access — يظهر زر لوحة أيقوني.
 *  - authenticated: جلسة بلا تلك الصلاحية — زر خروج أيقوني.
 * الصلاحية نفسها (وليس has_role('admin') المباشر) لأنها المعيار الحقيقي
 * الذي يستخدمه حارس /admin نفسه (src/routes/_authenticated/route.tsx).
 */
type AuthNavState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "authorized" }
  | { status: "authenticated"; email: string | null };

/** عنصر حالة تسجيل الدخول في الهيدر — أيقونة فقط لتقليل ازدحام الأدوات. */
function AuthNavControl({
  authState,
  solidHeader,
  onSignOut,
}: {
  authState: Exclude<AuthNavState, { status: "loading" }>;
  solidHeader: boolean;
  onSignOut: () => Promise<void>;
}) {
  const { language, t } = useLanguage();
  const iconClass = cn(
    "hidden h-10 w-10 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 lg:inline-flex",
    solidHeader
      ? "border-hairline bg-background/85 text-navy hover:border-primary/35 hover:bg-mist hover:text-primary focus-visible:ring-primary"
      : "border-primary-foreground/30 bg-primary-foreground/[0.08] text-primary-foreground backdrop-blur-sm hover:bg-primary-foreground/15 focus-visible:ring-primary-foreground/70",
  );

  if (authState.status === "authorized") {
    const label = t("dashboard");
    return (
      <Link to="/admin" className={iconClass} aria-label={label} title={label}>
        <LayoutDashboard className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
      </Link>
    );
  }

  if (authState.status === "authenticated") {
    const label = language === "en" ? "Sign out" : "تسجيل الخروج";
    return (
      <button
        type="button"
        onClick={() => void onSignOut()}
        aria-label={label}
        title={label}
        className={iconClass}
      >
        <LogOut className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
      </button>
    );
  }

  const label = t("signIn");
  return (
    <Link to="/auth" className={iconClass} aria-label={label} title={label}>
      <LogIn className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
    </Link>
  );
}

/**
 * الشعار الرسمي المورّد من العميل بالأوضاع المعتمدة:
 * - الرمز (symbol) على الشاشات الصغيرة حفاظًا على المساحة.
 * - القفل الأفقي (رمز + اسم) من sm وما فوق.
 * - نسخة navy/slate للخلفيات الفاتحة، ونسخة أحادية بيضاء للخلفيات الداكنة.
 */
export function Logo({ tone = "light" }: { tone?: "light" | "dark" | "muted" }) {
  const symbol =
    tone === "dark"
      ? "/brand/ama-symbol-navy.png"
      : tone === "muted"
        ? "/brand/ama-symbol-slate.png"
        : "/brand/ama-symbol-white.png";
  const lockup =
    tone === "light" ? "/brand/ama-lockup-white.png" : "/brand/ama-lockup-on-light.png";
  return (
    <span className="flex shrink-0 items-center">
      <img
        src={symbol}
        alt="AMA BUSINESS SOLUTIONS"
        width={1920}
        height={594}
        className="h-7 w-auto object-contain sm:hidden"
        loading="eager"
        decoding="async"
      />
      <img
        src={lockup}
        alt="AMA BUSINESS SOLUTIONS"
        width={1868}
        height={335}
        className={cn("hidden h-8 w-auto object-contain sm:block", tone === "dark" && "lg:h-9")}
        loading="eager"
        decoding="async"
      />
    </span>
  );
}

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [authState, setAuthState] = useState<AuthNavState>({ status: "loading" });
  const { language, t } = useLanguage();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 150, damping: 28, mass: 0.22 });

  // الخلفية الشفافة تفترض صورة/فيديو بطل داكنًا خلف الهيدر — هذا صحيح فقط
  // في الصفحة الرئيسية. كل الصفحات الأخرى تبدأ بخلفية فاتحة، لذا تُستخدم
  // فيها دائمًا نسخة الهيدر الصلبة ذات النص الداكن.
  const isHome = pathname === "/";
  const solidHeader = !isHome || scrolled;

  useEffect(() => {
    const onScroll = () => {
      const top = window.scrollY;
      setScrolled(top > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // حالة تسجيل الدخول العامة — تستخدم نفس دلالة الصلاحية (dashboard.access)
  // التي يستخدمها حارس /admin الفعلي، لا فحص has_role('admin') المباشر، حتى
  // يتطابق ما يظهر في الهيدر مع من يُسمح له فعليًا بدخول اللوحة.
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        const user = data.user;
        if (!user) {
          if (!cancelled) setAuthState({ status: "guest" });
          return;
        }
        const permissions = await fetchMyPermissions();
        if (cancelled) return;
        if (permissions.has(PERMISSIONS.dashboardAccess)) {
          setAuthState({ status: "authorized" });
        } else {
          setAuthState({ status: "authenticated", email: user.email ?? null });
        }
      } catch {
        if (!cancelled) setAuthState({ status: "guest" });
      }
    };
    void check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => void check());
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const navLabel = (l: (typeof navAnchors)[number]) => (language === "en" ? l.labelEn : l.label);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setAuthState({ status: "guest" });
      setOpen(false);
    }
  };

  const navItemClass = cn(
    "whitespace-nowrap text-sm font-semibold transition-colors",
    solidHeader
      ? "text-navy/75 hover:text-primary"
      : "text-primary-foreground/95 drop-shadow-sm hover:text-primary-foreground",
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={cn(
          "transition-all duration-300",
          solidHeader
            ? "border-b border-hairline bg-background/90 shadow-soft backdrop-blur-md"
            : "bg-transparent",
        )}
      >
        <div
          className={cn(
            "mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 transition-[padding] sm:px-6 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:gap-5",
            solidHeader ? "py-2.5 lg:py-3" : "py-3 lg:py-4",
          )}
        >
          <Link to="/" className="shrink-0 justify-self-start">
            <Logo tone={solidHeader ? "dark" : "light"} />
          </Link>

          <nav className="hidden items-center justify-center gap-4 xl:flex 2xl:gap-5">
            <Link
              to="/"
              activeProps={{
                className: cn(solidHeader ? "text-primary" : "text-primary-foreground"),
              }}
              className={navItemClass}
            >
              {t("home")}
            </Link>
            {navAnchors.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                activeProps={{
                  className: cn(solidHeader ? "text-primary" : "text-primary-foreground"),
                }}
                className={navItemClass}
              >
                {navLabel(l)}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2 justify-self-end">
            <LanguageSwitcher tone={solidHeader ? "light" : "dark"} />

            {authState.status !== "loading" && (
              <AuthNavControl authState={authState} solidHeader={solidHeader} onSignOut={signOut} />
            )}

            <Link
              to="/request"
              className={cn(
                "pulse-cta order-last hidden rounded-full px-5 py-2.5 text-sm font-semibold shadow-soft transition-all sm:inline-flex",
                solidHeader
                  ? "bg-primary text-primary-foreground hover:bg-secondary"
                  : "bg-primary text-primary-foreground ring-2 ring-primary-foreground/45 hover:bg-secondary hover:ring-primary-foreground/60",
              )}
            >
              {t("requestService")}
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={t("menu")}
              aria-expanded={open}
              className={cn(
                "grid h-10 w-10 place-items-center rounded-xl transition-colors xl:hidden",
                solidHeader
                  ? "border border-hairline bg-background text-navy"
                  : "border border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground",
              )}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                {open ? (
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* شريط تقدّم التصفّح أسفل الهيدر — يبدأ من اليمين (RTL) ويتمدّد مع
            نزول القارئ في الصفحة. */}
        <div className="h-0.5 w-full overflow-hidden bg-transparent" aria-hidden>
          <motion.div
            className="h-full w-full bg-primary"
            style={{
              scaleX: smoothProgress,
              transformOrigin: language === "en" ? "left center" : "right center",
            }}
          />
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: motionDuration.micro, ease: motionEase }}
            className="overflow-hidden border-t border-hairline bg-background xl:hidden"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6">
              <Link
                to="/"
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-navy hover:bg-mist"
              >
                {t("home")}
              </Link>
              {navAnchors.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-navy hover:bg-mist"
                >
                  {navLabel(l)}
                </Link>
              ))}
              {authState.status === "authorized" && (
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-bold text-primary hover:bg-mist"
                >
                  {t("dashboard")}
                </Link>
              )}
              {authState.status === "authenticated" && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label={language === "en" ? "Sign out" : "تسجيل الخروج"}
                  title={language === "en" ? "Sign out" : "تسجيل الخروج"}
                  className="grid h-11 w-11 place-items-center rounded-xl text-primary transition-colors hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <LogOut className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
              {authState.status === "guest" && (
                <Link
                  to="/auth"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-navy hover:bg-mist"
                >
                  {t("signIn")}
                </Link>
              )}

              <Link
                to="/request"
                onClick={() => setOpen(false)}
                className="mt-2 rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground ring-2 ring-primary-foreground/30"
              >
                {t("requestService")}
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
