import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { Mail, Phone } from "lucide-react";
import { navAnchors } from "@/data/site";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/lib/site-settings";
import { useLanguage } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { cn } from "@/lib/utils";

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={cn(
          "grid h-9 w-12 shrink-0 place-items-center rounded-xl text-base font-black",
          tone === "dark"
            ? "bg-primary-foreground text-primary"
            : "bg-primary text-primary-foreground",
        )}
        aria-hidden
      >
        AMA
      </span>
      <span className="leading-tight">
        <span
          className={cn(
            "block text-lg font-extrabold tracking-tight",
            tone === "dark" ? "text-navy" : "text-primary-foreground",
          )}
        >
          AMA BUSINESS SOLUTIONS
        </span>
        <span
          className={cn(
            "block text-[10px]",
            tone === "dark" ? "text-muted-foreground" : "text-primary-foreground/70",
          )}
        >
          شركة محمد عبدالرحمن العماج لحلول الأعمال
        </span>
      </span>
    </span>
  );
}

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const settings = useSiteSettings();
  const { language, t } = useLanguage();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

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
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      setProgress(scrollable > 0 ? Math.min(100, (top / scrollable) * 100) : 0);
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
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6 lg:py-4">
          <div className="flex min-w-0 items-center gap-8">
            <Link to="/" className="shrink-0">
              <Logo tone={solidHeader ? "dark" : "light"} />
            </Link>
            <nav className="hidden items-center gap-6 xl:flex">
              <Link
                to="/"
                className={cn(
                  "text-sm font-medium transition-colors",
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
                    "text-sm font-medium transition-colors",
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
            <div
              className={cn(
                "hidden items-center gap-3 border-e pe-3 text-xs lg:flex",
                solidHeader
                  ? "border-hairline text-muted-foreground"
                  : "border-primary-foreground/25 text-primary-foreground/85",
              )}
            >
              <a
                href={`mailto:${settings.email}`}
                dir="ltr"
                aria-label={t("email")}
                className="inline-flex items-center gap-1 transition-opacity hover:opacity-75"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden />
                <span className="hidden xl:inline">{settings.email}</span>
              </a>
              <a
                href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                dir="ltr"
                aria-label={t("phone")}
                className="inline-flex items-center gap-1 transition-opacity hover:opacity-75"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden />
                <span className="hidden xl:inline">{settings.phone}</span>
              </a>
            </div>

            <LanguageSwitcher tone={solidHeader ? "dark" : "light"} />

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
        <div className="h-0.5 w-full bg-transparent" aria-hidden>
          <div
            className="h-full bg-primary transition-[width] duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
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
              <div className="mt-1 flex items-center gap-4 border-t border-hairline px-3 pt-3 text-sm text-muted-foreground">
                <a
                  href={`mailto:${settings.email}`}
                  dir="ltr"
                  className="inline-flex items-center gap-1.5"
                >
                  <Mail className="h-4 w-4" aria-hidden />
                  {settings.email}
                </a>
                <a
                  href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}
                  dir="ltr"
                  className="inline-flex items-center gap-1.5"
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  {settings.phone}
                </a>
              </div>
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
