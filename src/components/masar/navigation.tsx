import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { navAnchors } from "@/data/site";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings, type SiteSettingsKey } from "@/lib/site-settings";
import { cn } from "@/lib/utils";

// روابط التواصل الاجتماعي المعروضة في الشريط العلوي، بترتيب ثابت. تُعرض فقط
// إن كان لها رابط مضبوط في الإعدادات.
const socialLinks: { key: SiteSettingsKey; label: string }[] = [
  { key: "linkedin", label: "in" },
  { key: "twitter", label: "X" },
  { key: "instagram", label: "ig" },
  { key: "youtube", label: "yt" },
];

/**
 * الشريط العلوي الرفيع — معلومات تواصل سريعة وروابط اجتماعية على خلفية
 * الهوية الزرقاء. ينطوي عند التمرير لأسفل فيبقى الشريط الرئيسي وحده ثابتًا،
 * حفاظًا على المساحة الرأسية دون فقدان المعلومة عند أعلى الصفحة. القيم تُقرأ
 * من إعدادات الموقع (site_settings) القابلة للتحرير من لوحة التحكم.
 */
function TopBar({ collapsed }: { collapsed: boolean }) {
  const settings = useSiteSettings();
  const phoneTel = settings.phone.replace(/[^\d+]/g, "");
  const activeSocials = socialLinks.filter((s) => settings[s.key]);
  return (
    <div
      className={cn(
        "overflow-hidden bg-primary text-primary-foreground transition-all duration-300",
        collapsed ? "max-h-0 opacity-0" : "max-h-12 opacity-100",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 text-xs sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <a
            href={`tel:${phoneTel}`}
            dir="ltr"
            className="inline-flex items-center gap-1.5 transition-opacity hover:opacity-80"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden
            >
              <path
                d="M3 5c0 8.3 6.7 15 15 15v-3.5l-4-1.5-2 2a12 12 0 01-5-5l2-2L6.5 5H3z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {settings.phone}
          </a>
          <a
            href={`mailto:${settings.email}`}
            dir="ltr"
            className="hidden items-center gap-1.5 transition-opacity hover:opacity-80 sm:inline-flex"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden
            >
              <path d="M3 6h18v12H3zM3 7l9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {settings.email}
          </a>
        </div>
        {activeSocials.length > 0 && (
          <div className="flex shrink-0 items-center gap-1.5">
            {activeSocials.map((s) => (
              <a
                key={s.key}
                href={settings[s.key]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.key}
                className="grid h-6 w-6 place-items-center rounded-md bg-primary-foreground/15 text-[10px] font-bold uppercase transition-opacity hover:opacity-80"
              >
                {s.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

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

  useEffect(() => {
    const onScroll = () => {
      const top = window.scrollY;
      setScrolled(top > 24);
      // نسبة التقدّم في تصفّح الصفحة: 0 عند الأعلى، 100 عند نهاية المحتوى.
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

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <TopBar collapsed={scrolled} />
      <div
        className={cn(
          "transition-all duration-300",
          scrolled
            ? "border-b border-hairline bg-background/85 shadow-soft backdrop-blur-md"
            : "bg-transparent",
        )}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 sm:px-6 lg:py-4">
          <div className="flex min-w-0 items-center gap-8">
            <Link to="/" className="shrink-0">
              <Logo tone={scrolled ? "dark" : "light"} />
            </Link>
            <nav className="hidden items-center gap-6 xl:flex">
              <Link
                to="/"
                className={cn(
                  "text-sm font-medium transition-colors",
                  scrolled
                    ? "text-muted-foreground hover:text-primary"
                    : "text-primary-foreground/90 hover:text-primary-foreground",
                )}
              >
                الرئيسية
              </Link>
              {navAnchors.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  activeProps={{
                    className: cn(scrolled ? "text-primary" : "text-primary-foreground"),
                  }}
                  className={cn(
                    "text-sm font-medium transition-colors",
                    scrolled
                      ? "text-muted-foreground hover:text-primary"
                      : "text-primary-foreground/90 hover:text-primary-foreground",
                  )}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isAdmin && (
              <Link
                to="/admin"
                className={cn(
                  "hidden rounded-full border px-4 py-2 text-sm font-semibold transition-colors lg:inline-flex",
                  scrolled
                    ? "border-hairline text-navy hover:border-primary hover:text-primary"
                    : "border-primary-foreground/35 bg-primary-foreground/10 text-primary-foreground backdrop-blur hover:bg-primary-foreground/20",
                )}
              >
                لوحة التحكم
              </Link>
            )}
            <Link
              to="/request"
              className={cn(
                "pulse-cta order-last hidden rounded-full px-5 py-2.5 text-sm font-semibold shadow-soft transition-all sm:inline-flex",
                scrolled
                  ? "bg-primary text-primary-foreground hover:bg-secondary"
                  : "bg-primary text-primary-foreground ring-2 ring-primary-foreground/45 hover:bg-secondary hover:ring-primary-foreground/60",
              )}
            >
              طلب خدمة
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="القائمة"
              aria-expanded={open}
              className={cn(
                "grid h-10 w-10 place-items-center rounded-xl transition-colors",
                scrolled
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
                الرئيسية
              </Link>
              {navAnchors.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-navy hover:bg-mist"
                >
                  {l.label}
                </Link>
              ))}
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-bold text-primary hover:bg-mist"
                >
                  لوحة التحكم
                </Link>
              )}

              <Link
                to="/request"
                onClick={() => setOpen(false)}
                className="mt-2 rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground ring-2 ring-primary-foreground/30"
              >
                طلب خدمة
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
