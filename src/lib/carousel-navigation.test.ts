import { describe, expect, test } from "bun:test";
import { carouselActionForKey } from "./carousel-navigation";

describe("carouselActionForKey", () => {
  test("follows visual reading order in RTL", () => {
    expect(carouselActionForKey("ArrowLeft", true)).toBe(1);
    expect(carouselActionForKey("ArrowRight", true)).toBe(-1);
  });

  test("follows visual reading order in LTR", () => {
    expect(carouselActionForKey("ArrowRight", false)).toBe(1);
    expect(carouselActionForKey("ArrowLeft", false)).toBe(-1);
  });

  test("supports boundary and unrelated keys", () => {
    expect(carouselActionForKey("Home", true)).toBe("start");
    expect(carouselActionForKey("End", false)).toBe("end");
    expect(carouselActionForKey("Enter", false)).toBe(0);
  });
});
