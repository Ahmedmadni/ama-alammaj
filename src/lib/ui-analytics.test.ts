import { describe, expect, test } from "bun:test";
import { ANALYTICS_CONSENT_KEY, readAnalyticsConsent } from "./ui-analytics";

describe("readAnalyticsConsent", () => {
  test("accepts only explicit consent values", () => {
    expect(readAnalyticsConsent({ getItem: () => "granted" })).toBe("granted");
    expect(readAnalyticsConsent({ getItem: () => "denied" })).toBe("denied");
    expect(readAnalyticsConsent({ getItem: () => "unexpected" })).toBeNull();
    expect(readAnalyticsConsent({ getItem: () => null })).toBeNull();
  });

  test("uses the stable public storage key", () => {
    expect(ANALYTICS_CONSENT_KEY).toBe("ama:analytics-consent");
  });

  test("fails closed when browser storage is unavailable", () => {
    expect(
      readAnalyticsConsent({
        getItem: () => {
          throw new Error("storage blocked");
        },
      }),
    ).toBeNull();
  });
});
