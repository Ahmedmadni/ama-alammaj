import { describe, expect, test } from "bun:test";
import { createIdleSessionController, type IdleSessionClock } from "./idle-session";

function createFakeClock(): IdleSessionClock & {
  advance: (ms: number) => void;
  pendingCount: () => number;
} {
  let now = 0;
  let nextId = 0;
  const timers = new Map<number, { due: number; callback: () => void }>();

  return {
    now: () => now,
    setTimeout: (callback, delayMs) => {
      const id = ++nextId;
      timers.set(id, { due: now + delayMs, callback });
      return id;
    },
    clearTimeout: (id) => {
      timers.delete(id);
    },
    advance: (ms) => {
      const target = now + ms;
      for (;;) {
        let dueId: number | null = null;
        let dueAt = Infinity;
        for (const [id, timer] of timers) {
          if (timer.due <= target && timer.due < dueAt) {
            dueId = id;
            dueAt = timer.due;
          }
        }
        if (dueId === null) break;
        const timer = timers.get(dueId);
        timers.delete(dueId);
        now = dueAt;
        timer?.callback();
      }
      now = target;
    },
    pendingCount: () => timers.size,
  };
}

describe("createIdleSessionController", () => {
  test("activity before the idle timeout postpones the warning", () => {
    const clock = createFakeClock();
    let warned = false;
    const controller = createIdleSessionController(
      { onWarn: () => (warned = true), onExpire: () => {} },
      { idleTimeoutMs: 1000, warningGraceMs: 500, clock },
    );
    controller.start();

    clock.advance(700);
    controller.reset(); // simulates user activity before the 2-minute mark
    clock.advance(700);
    expect(warned).toBe(false);

    clock.advance(300);
    expect(warned).toBe(true);
    controller.dispose();
  });

  test("elapsing the idle timeout without activity shows the warning", () => {
    const clock = createFakeClock();
    let warnedWith: number | null = null;
    const controller = createIdleSessionController(
      { onWarn: (ms) => (warnedWith = ms), onExpire: () => {} },
      { idleTimeoutMs: 1000, warningGraceMs: 500, clock },
    );
    controller.start();

    clock.advance(999);
    expect(warnedWith).toBeNull();

    clock.advance(1);
    expect(warnedWith).toBe(500);
    controller.dispose();
  });

  test("continuing during the warning clears it and restarts the idle timer", () => {
    const clock = createFakeClock();
    let warnCount = 0;
    let expired = false;
    const controller = createIdleSessionController(
      {
        onWarn: () => (warnCount += 1),
        onExpire: () => (expired = true),
      },
      { idleTimeoutMs: 1000, warningGraceMs: 500, clock },
    );
    controller.start();

    clock.advance(1000);
    expect(warnCount).toBe(1);
    expect(controller.isWarning()).toBe(true);

    controller.reset(); // "متابعة الجلسة"
    expect(controller.isWarning()).toBe(false);

    clock.advance(500); // the old grace deadline would have hit here
    expect(expired).toBe(false);

    clock.advance(500); // a fresh idle period has now elapsed
    expect(warnCount).toBe(2);
    controller.dispose();
  });

  test("an unanswered warning expires into logout after the grace period", () => {
    const clock = createFakeClock();
    let expired = false;
    const controller = createIdleSessionController(
      { onWarn: () => {}, onExpire: () => (expired = true) },
      { idleTimeoutMs: 1000, warningGraceMs: 500, clock },
    );
    controller.start();

    clock.advance(1000);
    expect(expired).toBe(false);

    clock.advance(499);
    expect(expired).toBe(false);

    clock.advance(1);
    expect(expired).toBe(true);
    controller.dispose();
  });

  test("disposing during the warning (manual logout) cancels the pending expiry exactly once", () => {
    const clock = createFakeClock();
    let expireCount = 0;
    const controller = createIdleSessionController(
      { onWarn: () => {}, onExpire: () => (expireCount += 1) },
      { idleTimeoutMs: 1000, warningGraceMs: 500, clock },
    );
    controller.start();
    clock.advance(1000); // warning shown

    controller.dispose(); // "تسجيل الخروج"
    clock.advance(500); // the grace deadline would have hit here
    expect(expireCount).toBe(0);

    controller.dispose(); // a later unmount must not double-fire anything
    expect(expireCount).toBe(0);
  });

  test("dispose clears every scheduled timer, leaving nothing pending", () => {
    const clock = createFakeClock();
    const controller = createIdleSessionController(
      { onWarn: () => {}, onExpire: () => {} },
      { idleTimeoutMs: 1000, warningGraceMs: 500, clock },
    );
    controller.start();
    clock.advance(1000); // warning + tick + grace timers now pending
    expect(clock.pendingCount()).toBeGreaterThan(0);

    controller.dispose();
    expect(clock.pendingCount()).toBe(0);
  });
});
