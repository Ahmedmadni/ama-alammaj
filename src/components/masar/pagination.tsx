import type { ReactNode } from "react";

/**
 * تنقّل صفحات بسيط — يستقبل رابطي السابق/التالي جاهزين من الصفحة المستدعية
 * حتى يبقى تحقّق أنواع المسارات في TanStack Router سليمًا لكل مسار على حدة،
 * مع توحيد الشكل والنصوص في مكان واحد. الروابط حقيقية وقابلة للزحف.
 */
export function Pagination({
  page,
  pageCount,
  prev,
  next,
}: {
  page: number;
  pageCount: number;
  prev: ReactNode;
  next: ReactNode;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav
      aria-label="تنقّل بين صفحات المقالات"
      className="mt-10 flex items-center justify-center gap-4"
    >
      {prev}
      <span className="text-sm text-muted-foreground">
        صفحة {page} من {pageCount}
      </span>
      {next}
    </nav>
  );
}

export const pageLinkClass =
  "rounded-full border border-hairline px-5 py-2 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary";

export const pageLinkDisabledClass =
  "pointer-events-none rounded-full border border-hairline px-5 py-2 text-sm font-semibold text-muted-foreground opacity-50";
