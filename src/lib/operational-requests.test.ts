import { describe, expect, test } from "bun:test";
import {
  isActiveReviewRequest,
  isArchivedRequest,
  isOperationalRequest,
} from "./operational-requests";

describe("admin request lifecycle visibility", () => {
  test("incomplete requests stay in review only", () => {
    const row = { status: "incomplete", assigned_to: null };
    expect(isActiveReviewRequest(row)).toBe(true);
    expect(isOperationalRequest(row)).toBe(false);
  });

  test("new requests stay in review only", () => {
    const row = { status: "new", assigned_to: null };
    expect(isActiveReviewRequest(row)).toBe(true);
    expect(isOperationalRequest(row)).toBe(false);
  });

  test("approved but unassigned requests stay in review", () => {
    const row = { status: "qualified", assigned_to: null };
    expect(isActiveReviewRequest(row)).toBe(true);
    expect(isOperationalRequest(row)).toBe(false);
  });

  test("assigned and later active statuses are operational", () => {
    for (const status of ["assigned", "contacted", "following_up", "customer", "completed"]) {
      expect(isOperationalRequest({ status, assigned_to: "staff-id" })).toBe(true);
    }
  });

  test("assignment alone never makes an unapproved request operational", () => {
    for (const status of ["incomplete", "new", "qualified", "rejected"]) {
      expect(isOperationalRequest({ status, assigned_to: "staff-id" })).toBe(false);
    }
  });

  test("terminal outcomes live in archive", () => {
    for (const status of ["rejected", "closed", "cancelled", "not_interested"]) {
      expect(isArchivedRequest({ status })).toBe(true);
    }
    expect(isArchivedRequest({ status: "completed" })).toBe(false);
  });
});
