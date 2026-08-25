export const STICKY_TOP_PX = 96;
export const BOTTOM_GAP_PX = 28;
export const STICKY_PIN_PX = 110;
export const MIN_COVER_PX = 160;
export const COVER_BOTTOM_REVEAL_PX = 48;

export type StickyGeometry = {
  availableHeight: number;
  coverDistance: number;
  fits: boolean;
  wrapperHeight: number | null;
};

/**
 * Pure sticky-card sizing shared by the runtime and its regression tests.
 * Keeping viewport math outside React makes short-screen edge cases explicit.
 */
export function calculateStickyGeometry(
  contentHeight: number,
  viewportHeight: number,
): StickyGeometry {
  const safeContentHeight = Math.max(0, contentHeight);
  const availableHeight = Math.max(0, viewportHeight - STICKY_TOP_PX - BOTTOM_GAP_PX);
  const fits = safeContentHeight <= availableHeight;

  if (!fits) {
    return { availableHeight, coverDistance: 0, fits: false, wrapperHeight: null };
  }

  const coverDistance = Math.max(
    MIN_COVER_PX,
    Math.min(
      Math.max(0, safeContentHeight - COVER_BOTTOM_REVEAL_PX),
      Math.max(0, availableHeight - COVER_BOTTOM_REVEAL_PX),
    ),
  );

  return {
    availableHeight,
    coverDistance,
    fits: true,
    wrapperHeight: safeContentHeight + STICKY_PIN_PX + coverDistance,
  };
}
