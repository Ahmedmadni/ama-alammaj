import { describe, expect, test } from "bun:test";
import {
  BOTTOM_GAP_PX,
  MIN_COVER_PX,
  STICKY_PIN_PX,
  STICKY_TOP_PX,
  calculateStickyGeometry,
} from "./sticky-geometry";

describe("calculateStickyGeometry", () => {
  test("keeps a fitting card pinned through its full cover distance", () => {
    const geometry = calculateStickyGeometry(620, 900);

    expect(geometry).toEqual({
      availableHeight: 900 - STICKY_TOP_PX - BOTTOM_GAP_PX,
      coverDistance: 572,
      fits: true,
      wrapperHeight: 620 + STICKY_PIN_PX + 572,
    });
  });

  test("falls back to natural flow on a short viewport", () => {
    expect(calculateStickyGeometry(700, 768)).toEqual({
      availableHeight: 768 - STICKY_TOP_PX - BOTTOM_GAP_PX,
      coverDistance: 0,
      fits: false,
      wrapperHeight: null,
    });
  });

  test("preserves a useful minimum transition for short cards", () => {
    const geometry = calculateStickyGeometry(120, 900);

    expect(geometry.coverDistance).toBe(MIN_COVER_PX);
    expect(geometry.wrapperHeight).toBe(120 + STICKY_PIN_PX + MIN_COVER_PX);
  });

  test("sanitizes negative measurements during resize", () => {
    expect(calculateStickyGeometry(-20, 0)).toEqual({
      availableHeight: 0,
      coverDistance: MIN_COVER_PX,
      fits: true,
      wrapperHeight: STICKY_PIN_PX + MIN_COVER_PX,
    });
  });
});
