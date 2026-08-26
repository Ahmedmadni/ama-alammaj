export type CarouselKeyAction = -1 | 0 | 1 | "end" | "start";

/** Maps physical arrow keys to editorial previous/next intent in both directions. */
export function carouselActionForKey(key: string, rtl: boolean): CarouselKeyAction {
  if (key === "Home") return "start";
  if (key === "End") return "end";
  if (key === "ArrowRight") return rtl ? -1 : 1;
  if (key === "ArrowLeft") return rtl ? 1 : -1;
  return 0;
}
