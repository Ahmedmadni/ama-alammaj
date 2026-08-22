import type { ReactElement } from "react";
import { cn } from "@/lib/utils";

/**
 * مجموعة أيقونات "لماذا نحن" المتّجهة: مخطط، تكامل طبقات، فريق، انطلاق،
 * شاشة، ترس، شبكة، نجمة. كلها بخطوط currentColor فترث لون النص المحيط،
 * وتتكامل مع أي خلفية دون صور نقطية. زخرفية (aria-hidden).
 */
export type WhyUsIconName =
  "strategy" | "layers" | "team" | "rocket" | "screen" | "gear" | "grid" | "star" | "network";

const paths: Record<WhyUsIconName, ReactElement> = {
  strategy: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M7 16l3.5-4 3 2.5L20 7" />
      <circle cx="20" cy="7" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3l8 4-8 4-8-4 8-4z" />
      <path d="M4 12l8 4 8-4" />
      <path d="M4 17l8 4 8-4" />
    </>
  ),
  team: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3.5 20a5.5 5.5 0 0111 0" />
      <path d="M16 6.2a3 3 0 010 5.6" />
      <path d="M15.5 14.6A5.5 5.5 0 0120.5 20" />
    </>
  ),
  rocket: (
    <>
      <path d="M12 3c3.2 3 4.5 6.5 4.5 10.5L12 17l-4.5-3.5C7.5 9.5 8.8 6 12 3z" />
      <circle cx="12" cy="9.5" r="1.7" />
      <path d="M7.5 15.5c-2 1-2.5 3.5-2.5 3.5s2.5-.5 3.5-2.5M16.5 15.5c2 1 2.5 3.5 2.5 3.5s-2.5-.5-3.5-2.5" />
    </>
  ),
  screen: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="1.5" />
      <path d="M8 20h8M12 16v4" />
      <path d="M7 11l2.5-2.5L12 11l4-4" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </>
  ),
  star: <path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7L12 3z" />,
  network: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="18" r="2" />
      <path d="M12 7v4M12 11l-5.5 5M12 11l5.5 5" />
    </>
  ),
};

export function WhyUsIcon({ name, className }: { name: WhyUsIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-5 w-5", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
}

/** ترتيب افتراضي يغطي بنود "لماذا AMA" الستة بالتناوب. */
export const whyUsIconOrder: WhyUsIconName[] = [
  "strategy",
  "layers",
  "team",
  "rocket",
  "screen",
  "gear",
];
