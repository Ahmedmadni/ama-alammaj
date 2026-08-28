import { useEffect } from "react";

const SW_URL = "/sw.js";

/**
 * يسجّل عامل الخدمة بلا الاستعانة بكاش المتصفح لملف العامل نفسه. العامل
 * الجديد يتفعّل فورًا، وcontrollerchange يعيد تحميل المستند مرة واحدة كي لا
 * تبقى تبويبات Firefox/PWA على حزمة مصادقة قديمة بعد النشر.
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

    navigator.serviceWorker
      .register(SW_URL, { updateViaCache: "none" })
      .then((registration) => {
        void registration.update();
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
