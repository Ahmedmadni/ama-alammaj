import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import { navAnchors } from "@/data/site";
import { cn } from "@/lib/utils";

export function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className="flex items-center gap-2">
      <span
        className={cn(
          "grid h-9 w-12 shrink-0 place-items-center rounded-xl text-base font-black",
          tone === "dark" ? "bg-primary-foreground text-primary" : "bg-primary text-primary-foreground",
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
          العماج
        </span>
        <span
          className={cn(
            "block text-[10px]",
            tone === "dark" ? "text-muted-foreground" : "text-primary-foreground/70",
          )}
        >
          شركة العماج محمد عبدالرحمن للخدمات المتكاملة
        </span>
      </span>
    </span>
  );
}


export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "border-b border-hairline bg-background/85 shadow-soft backdrop-blur-md" : "bg-transparent",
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
                scrolled ? "text-navy/80 hover:text-primary" : "text-primary-foreground/90 hover:text-primary-foreground",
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
                  scrolled ? "text-navy/80 hover:text-primary" : "text-primary-foreground/90 hover:text-primary-foreground",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/request"
            className={cn(
              "hidden rounded-full px-5 py-2.5 text-sm font-semibold shadow-soft transition-all sm:inline-flex",
              scrolled
                ? "bg-primary text-primary-foreground hover:bg-secondary"
                : "bg-primary text-primary-foreground ring-2 ring-primary-foreground/45 hover:bg-secondary hover:ring-primary-foreground/60",
            )}
          >
            ابدأ مشروعك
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
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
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

              <Link
                to="/request"
                onClick={() => setOpen(false)}
                className="mt-2 rounded-full bg-primary px-5 py-3 text-center text-sm font-semibold text-primary-foreground ring-2 ring-primary-foreground/30"
              >
                ابدأ مشروعك
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

