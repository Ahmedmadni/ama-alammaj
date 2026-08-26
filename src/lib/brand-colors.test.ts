import { describe, expect, test } from "bun:test";
import { brandColors, contrastRatio } from "./brand-colors";

describe("approved AMA brand palette", () => {
  test("keeps the supplied identity colors exact", () => {
    expect(brandColors).toEqual({ white: "#FFFFFF", navy: "#0A104C", slate: "#5A728A" });
  });

  test("keeps white text accessible on both identity colors", () => {
    expect(contrastRatio(brandColors.white, brandColors.navy)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(brandColors.white, brandColors.slate)).toBeGreaterThanOrEqual(4.5);
  });
});
