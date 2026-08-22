import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * خلفية شبكية دقيقة (نقاط أو خطوط رفيعة جدًا) للأقسام النصّية الداخلية.
 * تعتمد <pattern> فتبقى خفيفة مهما اتّسعت المساحة، وبلون الحدود المحايد
 * حتى لا تنافس المحتوى. زخرفية بحتة (aria-hidden).
 */
export function GridBackground({
  variant = "dots",
  className,
}: {
  variant?: "dots" | "lines";
  className?: string;
}) {
  const pid = useId().replace(/:/g, "");
  return (
    <div className={cn("pointer-events-none absolute inset-0 -z-10", className)} aria-hidden>
      <svg width="100%" height="100%" fill="none" className="h-full w-full">
        <defs>
          <pattern id={pid} width="34" height="34" patternUnits="userSpaceOnUse">
            {variant === "dots" ? (
              <circle cx="1.5" cy="1.5" r="1.5" fill="var(--hairline)" />
            ) : (
              <path d="M34 0H0V34" stroke="var(--hairline)" strokeWidth="0.6" fill="none" />
            )}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${pid})`} opacity="0.55" />
      </svg>
    </div>
  );
}
