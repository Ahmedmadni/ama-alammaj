import { useEffect } from "react";
import { toast } from "sonner";

const SW_URL = "/sw.js";

/**
 * يسجّل عامل الخدمة (public/sw.js) بعد التحميل. عند توفر نسخة جديدة يُعرض
 * toast بسيط لإعادة التحميل بدل استبدال الصفحة تلقائيًا تحت المستخدم أثناء
 * استخدامه — تحديث بلا واجهة معقّدة، لكن أيضًا بلا بقاء طويل على نسخة قديمة.
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    let reloading = false;
    const onControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const promptUpdate = (worker: ServiceWorker) => {
      toast("يتوفر تحديث جديد للموقع", {
        description: "أعد تحميل الصفحة للحصول على أحدث نسخة.",
        action: {
          label: "تحديث",
          onClick: () => worker.postMessage({ type: "SKIP_WAITING" }),
        },
        duration: Infinity,
      });
    };

    navigator.serviceWorker
      .register(SW_URL)
      .then((registration) => {
        if (registration.waiting && registration.active) {
          promptUpdate(registration.waiting);
        }
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              promptUpdate(installing);
            }
          });
        });
      })
      .catch(() => {
        // فشل التسجيل تحسين تدريجي فقط — لا يجب أن يكسر الموقع.
      });

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  return null;
}
