import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, Languages } from "lucide-react";
import { useLanguage, type Language } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * زر ترجمة أصلي بالكامل — لا أداة ترجمة خارجية متصلة به. حالة اللغة
 * مصدرها الوحيد LanguageProvider (useLanguage)؛ الاختيار هنا يستدعي
 * setLanguage مباشرة فقط.
 */
export function LanguageSwitcher({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { language, setLanguage, t } = useLanguage();

  const select = (lang: Language) => {
    if (lang !== language) setLanguage(lang);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${t("changeLanguage")} — ${language === "ar" ? "AR" : "EN"}`}
          title={`${t("changeLanguage")} — ${language === "ar" ? "AR" : "EN"}`}
          className={cn(
            "inline-flex h-9 items-center gap-1 rounded-full border px-2 text-[11px] font-bold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2",
            tone === "dark"
              ? "border-primary-foreground/25 text-primary-foreground hover:bg-primary-foreground/10 focus-visible:ring-primary-foreground/70"
              : "border-hairline text-navy hover:bg-mist focus-visible:ring-primary",
          )}
        >
          <Languages className="h-4 w-4" aria-hidden />
          <span className="tabular-nums">{language === "ar" ? "AR" : "EN"}</span>
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuItem
          onClick={() => select("ar")}
          aria-current={language === "ar" ? "true" : undefined}
          className="justify-between"
        >
          <span>{t("arabic")}</span>
          {language === "ar" && <Check className="h-4 w-4 text-primary" aria-hidden />}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => select("en")}
          aria-current={language === "en" ? "true" : undefined}
          className="justify-between"
        >
          <span>{t("english")}</span>
          {language === "en" && <Check className="h-4 w-4 text-primary" aria-hidden />}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
