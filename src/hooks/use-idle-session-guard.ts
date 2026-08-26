import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { createIdleSessionController, WARNING_GRACE_MS } from "@/lib/idle-session";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

/** يبلّغ تبويبات أخرى بأن الجلسة انتهت (تسجيل خروج يدوي أو تلقائي بالخمول). */
const IDLE_LOGOUT_STORAGE_KEY = "ama:idle-logout-at";

export function useIdleSessionGuard() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(Math.ceil(WARNING_GRACE_MS / 1000));
  const controllerRef = useRef<ReturnType<typeof createIdleSessionController> | null>(null);
  const loggingOutRef = useRef(false);

  const logout = useCallback(
    async (broadcastToOtherTabs: boolean) => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      controllerRef.current?.dispose();
      setOpen(false);
      if (broadcastToOtherTabs) {
        try {
          localStorage.setItem(IDLE_LOGOUT_STORAGE_KEY, String(Date.now()));
        } catch {
          // التخزين قد يكون غير متاح (وضع تصفح خاص) — تسجيل الخروج في هذا
          // التبويب يستمر رغم ذلك، فقط بلا مزامنة عبر التبويبات الأخرى.
        }
      }
      await supabase.auth.signOut();
      navigate({ to: "/auth", replace: true });
    },
    [navigate],
  );

  useEffect(() => {
    const controller = createIdleSessionController({
      onWarn: (warningGraceMs) => {
        setRemainingSeconds(Math.ceil(warningGraceMs / 1000));
        setOpen(true);
      },
      onTick: (remainingMs) => setRemainingSeconds(Math.ceil(remainingMs / 1000)),
      onExpire: () => void logout(true),
    });
    controllerRef.current = controller;
    controller.start();

    // النشاط أثناء الخمول العادي يعيد ضبط المؤقّت؛ بعد ظهور التحذير، فقط قرار
    // صريح (متابعة/تسجيل خروج) يغيّر الحالة — تمرير الفأرة أو تمرير الصفحة
    // عرضيًا لا يجب أن يُسقط تحذير أمني بصمت.
    const onActivity = () => {
      if (loggingOutRef.current || controller.isWarning()) return;
      controller.reset();
    };
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === IDLE_LOGOUT_STORAGE_KEY && event.newValue) {
        void logout(false);
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
      window.removeEventListener("storage", onStorage);
      controller.dispose();
      controllerRef.current = null;
    };
  }, [logout]);

  const continueSession = useCallback(() => {
    if (loggingOutRef.current) return;
    setOpen(false);
    controllerRef.current?.reset();
  }, []);

  const manualLogout = useCallback(() => {
    void logout(true);
  }, [logout]);

  return { open, remainingSeconds, continueSession, manualLogout };
}
