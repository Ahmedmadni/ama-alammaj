import type { ComponentType } from "react";
import { useLanguage, type Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function SaudiFlagIcon() {
  return (
    <svg viewBox="0 0 32 22" className="h-4 w-6 rounded-[2px]" aria-hidden>
      <rect width="32" height="22" fill="#006C35" />
      <text x="16" y="12" textAnchor="middle" fontSize="7" fill="#fff" fontFamily="sans-serif">
        السعودية
      </text>
      <rect x="8" y="16" width="16" height="1.6" fill="#fff" />
    </svg>
  );
}

function UsFlagIcon() {
  return (
    <svg viewBox="0 0 32 22" className="h-4 w-6 rounded-[2px]" aria-hidden>
      <rect width="32" height="22" fill="#B22234" />
      {[1, 3, 5, 7, 9, 11].map((y) => (
        <rect key={y} y={(y * 22) / 13} width="32" height={22 / 13} fill="#fff" />
      ))}
      <rect width="14" height="12" fill="#3C3B6E" />
    </svg>
  );
}

type Option = { value: Language; label: string; flag: ComponentType };

const options: Option[] = [
  { value: "ar", label: "AR", flag: SaudiFlagIcon },
  { value: "en", label: "EN", flag: UsFlagIcon },
];

/**
 * مبدّل اللغة: علمان جنبًا إلى جنب بفاصل، واللغة الفعّالة تُميَّز بإطار. يعمل
 * على أي خلفية عبر تمرير tone، بنفس نمط Logo في navigation.tsx.
 */
export function LanguageSwitcher({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-full border p-1",
        tone === "dark"
          ? "border-hairline bg-background"
          : "border-primary-foreground/25 bg-primary-foreground/10",
      )}
      role="group"
      aria-label={t("language")}
    >
      {options.map((opt, i) => {
        const Flag = opt.flag;
        const active = language === opt.value;
        return (
          <div key={opt.value} className="flex items-center">
            {i > 0 && (
              <span
                className={cn(
                  "mx-0.5 h-4 w-px",
                  tone === "dark" ? "bg-hairline" : "bg-primary-foreground/25",
                )}
                aria-hidden
              />
            )}
            <button
              type="button"
              onClick={() => setLanguage(opt.value)}
              aria-pressed={active}
              aria-label={opt.value === "ar" ? "العربية" : "English"}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold transition-colors",
                active
                  ? tone === "dark"
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary-foreground text-navy"
                  : tone === "dark"
                    ? "text-muted-foreground hover:text-navy"
                    : "text-primary-foreground/75 hover:text-primary-foreground",
              )}
            >
              <Flag />
              {opt.label}
            </button>
          </div>
        );
      })}
    </div>
  );
}
