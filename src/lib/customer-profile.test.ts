import { describe, expect, it } from "bun:test";
import { isProfileComplete } from "./customer-profile";

describe("isProfileComplete", () => {
  it("is false for a null profile (no row yet)", () => {
    expect(isProfileComplete(null)).toBe(false);
  });

  it("is false when the name is missing", () => {
    expect(isProfileComplete({ fullName: null, phone: "+966501234567", company: null })).toBe(
      false,
    );
  });

  it("is false when the phone is missing", () => {
    expect(isProfileComplete({ fullName: "أحمد", phone: null, company: null })).toBe(false);
  });

  it("is false when required fields are only whitespace", () => {
    expect(isProfileComplete({ fullName: "   ", phone: "  ", company: null })).toBe(false);
  });

  it("is true once name and phone are both present, company remaining optional", () => {
    expect(isProfileComplete({ fullName: "أحمد", phone: "+966501234567", company: null })).toBe(
      true,
    );
  });
});
