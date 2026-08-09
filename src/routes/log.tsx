import { createFileRoute, redirect } from "@tanstack/react-router";

/** رابط مختصر لتفعيل صفحة الدخول ولوحة التحكم: أضف "log" في نهاية الرابط. */
export const Route = createFileRoute("/log")({
  ssr: false,
  beforeLoad: () => {
    throw redirect({ to: "/auth" });
  },
  component: () => null,
});
