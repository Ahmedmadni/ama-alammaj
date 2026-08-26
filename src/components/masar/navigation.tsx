import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence, useScroll, useSpring } from "motion/react";
import { navAnchors } from "@/data/site";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/masar/language-switcher";
import { cn } from "@/lib/utils";
import { motionDuration, motionEase } from "@/lib/motion-tokens";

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
  const [isAdmin, setIsAdmin] = useState(false);
  const { language, t } = useLanguage();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 150, damping: 28, mass: 0.22 });

  // الخلفية الشفافة تفترض صورة بطل داكنة خلف الهيدر — هذا صحيح فقط في
  // الصفحة الرئيسية (Hero بصورة). كل الصفحات الأخرى تبدأ بخلفية فاتحة
  // (mesh-blue)، فنص أبيض شفاف عليها يختفي؛ لذا تُستخدم دائمًا الخلفية
  // الفاتحة/الفاتحة النص الداكن هناك بصرف النظر عن حالة التمرير.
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

  // رابط لوحة التحكم يظهر فقط لمن يملك صلاحية admin فعليًا في قاعدة البيانات.
  // هذا إظهار/إخفاء للراحة فقط؛ الحماية الحقيقية في حارس المسار وسياسات RLS.
  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (!uid) {
        if (!cancelled) setIsAdmin(false);
        return;
      }
      const { data: admin } = await supabase.rpc("has_role", {
        _user_id: uid,
        _role: "admin",
      });
      if (!cancelled) setIsAdmin(Boolean(admin));
    };
    void check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => void check());
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const navLabel = (l: (typeof navAnchors)[number]) => (language === "en" ? l.labelEn : l.label);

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
            "mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 transition-[padding] sm:px-6",
            solidHeader ? "py-2.5 lg:py-3" : "py-3 lg:py-4",
          )}
        >
          <div className="flex min-w-0 items-center gap-6">
            <Link to="/" className="shrink-0">
              <Logo tone={solidHeader ? "dark" : "light"} />
            </Link>
            <nav className="hidden items-center gap-5 xl:flex">
              <Link
                to="/"
                className={cn(
                  "whitespace-nowrap text-sm font-medium transition-colors",
                  solidHeader
                    ? "text-muted-foreground hover:text-primary"
                    : "text-primary-foreground/90 hover:text-primary-foreground",
                )}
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
                  className={cn(
                    "whitespace-nowrap text-sm font-medium transition-colors",
                    solidHeader
                      ? "text-muted-foreground hover:text-primary"
                      : "text-primary-foreground/90 hover:text-primary-foreground",
                  )}
                >
                  {navLabel(l)}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher tone={solidHeader ? "light" : "dark"} />

            {isAdmin && (
              <Link
                to="/admin"
                className={cn(
                  "hidden rounded-full border px-4 py-2 text-sm font-semibold transition-colors lg:inline-flex",
                  solidHeader
                    ? "border-hairline text-navy hover:border-primary hover:text-primary"
                    : "border-primary-foreground/35 bg-primary-foreground/10 text-primary-foreground backdrop-blur hover:bg-primary-foreground/20",
                )}
              >
                {t("dashboard")}
              </Link>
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
                "grid h-10 w-10 place-items-center rounded-xl transition-colors",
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
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-bold text-primary hover:bg-mist"
                >
                  {t("dashboard")}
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
