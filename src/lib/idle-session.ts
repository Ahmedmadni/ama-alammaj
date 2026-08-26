/**
 * منطق مؤقّت الخمول بمعزل عن React وDOM ليكون قابلاً للاختبار بساعة زمنية
 * وهمية. هذا تخفيف فقط لبقاء جلسة مفتوحة على جهاز مهجور — الحماية الفعلية
 * تبقى في Supabase Auth وRLS، لا في هذا المؤقّت.
 */

export const IDLE_TIMEOUT_MS = 2 * 60 * 1000;
export const WARNING_GRACE_MS = 30 * 1000;

export type IdleSessionClock = {
  now: () => number;
  setTimeout: (callback: () => void, delayMs: number) => number;
  clearTimeout: (id: number) => void;
};

const realClock: IdleSessionClock = {
  now: () => Date.now(),
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs) as unknown as number,
  clearTimeout: (id) => clearTimeout(id as unknown as ReturnType<typeof setTimeout>),
};

export type IdleSessionCallbacks = {
  /** المستخدم بلغ حد الخمول: افتح تحذيرًا يمنحه warningGraceMs للرد. */
  onWarn: (warningGraceMs: number) => void;
  /** تحديث دوري (~ثانية) للوقت المتبقي أثناء التحذير، لعرض العدّاد فقط. */
  onTick?: (remainingMs: number) => void;
  /** انتهت مهلة التحذير بلا رد: نفّذ تسجيل الخروج. */
  onExpire: () => void;
};

export type IdleSessionOptions = {
  idleTimeoutMs?: number;
  warningGraceMs?: number;
  clock?: IdleSessionClock;
};

export type IdleSessionController = {
  /** ابدأ (أو أعد ضبط) مؤقّت الخمول من الصفر. */
  start: () => void;
  /** استمرار الجلسة: ألغِ التحذير الحالي إن وُجد وأعد ضبط مؤقّت الخمول. */
  reset: () => void;
  /** أوقف كل شيء نهائيًا (تفريغ عند unmount أو بعد تسجيل خروج). */
  dispose: () => void;
  isWarning: () => boolean;
};

export function createIdleSessionController(
  callbacks: IdleSessionCallbacks,
  options: IdleSessionOptions = {},
): IdleSessionController {
  const idleTimeoutMs = options.idleTimeoutMs ?? IDLE_TIMEOUT_MS;
  const warningGraceMs = options.warningGraceMs ?? WARNING_GRACE_MS;
  const clock = options.clock ?? realClock;

  let idleTimer: number | null = null;
  let graceTimer: number | null = null;
  let tickTimer: number | null = null;
  let warning = false;
  let disposed = false;

  function clearIdleTimer() {
    if (idleTimer !== null) {
      clock.clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function clearGraceTimers() {
    if (graceTimer !== null) {
      clock.clearTimeout(graceTimer);
      graceTimer = null;
    }
    if (tickTimer !== null) {
      clock.clearTimeout(tickTimer);
      tickTimer = null;
    }
  }

  function scheduleTick(deadline: number) {
    if (disposed || !warning) return;
    const remaining = Math.max(0, deadline - clock.now());
    callbacks.onTick?.(remaining);
    if (remaining <= 0) return;
    tickTimer = clock.setTimeout(
      () => {
        tickTimer = null;
        scheduleTick(deadline);
      },
      Math.min(1000, remaining),
    );
  }

  function beginWarning() {
    if (disposed) return;
    warning = true;
    const deadline = clock.now() + warningGraceMs;
    callbacks.onWarn(warningGraceMs);
    scheduleTick(deadline);
    graceTimer = clock.setTimeout(() => {
      graceTimer = null;
      warning = false;
      clearGraceTimers();
      callbacks.onExpire();
    }, warningGraceMs);
  }

  function scheduleIdle() {
    clearIdleTimer();
    idleTimer = clock.setTimeout(() => {
      idleTimer = null;
      beginWarning();
    }, idleTimeoutMs);
  }

  function reset() {
    if (disposed) return;
    warning = false;
    clearGraceTimers();
    scheduleIdle();
  }

  function dispose() {
    disposed = true;
    warning = false;
    clearIdleTimer();
    clearGraceTimers();
  }

  return { start: reset, reset, dispose, isWarning: () => warning };
}
