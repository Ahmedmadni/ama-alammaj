import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useMotionValue, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotionSafe } from "@/lib/motion-tokens";

export const STICKY_TOP_PX = 96;
export const BOTTOM_GAP_PX = 24;

export function useIsDesktop(minWidth = 1024) {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${minWidth}px)`);
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [minWidth]);
  return isDesktop;
}

/** Enable lightweight scroll stories only on desktop and when reduced motion is not requested. */
export function useScrollStoryEnabled(minWidth = 1024) {
  const isDesktop = useIsDesktop(minWidth);
  const prefersReducedMotion = useReducedMotionSafe();
  return isDesktop && !prefersReducedMotion;
}

export function useIsCompactDesktop() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px) and (max-height: 820px)");
    const update = () => setCompact(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return compact;
}

export type StickyCardState = {
  contentRef: RefObject<HTMLDivElement | null>;
  wrapperRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  wrapperStyle: CSSProperties;
  stickyStyle: CSSProperties;
  scale: MotionValue<number>;
  y: MotionValue<number>;
  veilOpacity: MotionValue<number>;
};

/**
 * Compatibility state for sections that historically used sticky stacking.
 * Phase B intentionally keeps this permanently disabled so every section stays
 * in normal document flow without measured heights, negative margins, observers,
 * or scroll-linked cover transforms.
 */
export function useStickySectionCard(): StickyCardState {
  const contentRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scale = useMotionValue(1);
  const y = useMotionValue(0);
  const veilOpacity = useMotionValue(0);

  return {
    contentRef,
    wrapperRef,
    enabled: false,
    wrapperStyle: {},
    stickyStyle: {},
    scale,
    y,
    veilOpacity,
  };
}

/**
 * Legacy shell name retained for call-site compatibility. It now renders a
 * normal-flow section card only; no sticky geometry is applied.
 */
export function StickySectionCardShell({
  state,
  className,
  children,
}: {
  state: StickyCardState;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div ref={state.wrapperRef} className="relative isolate z-0" data-motion-sticky="disabled">
      <motion.div
        ref={state.contentRef}
        className={cn(
          "relative mx-3 overflow-hidden rounded-[1.75rem] border border-hairline bg-background shadow-lift sm:mx-4 lg:mx-6",
          className,
        )}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function StickySectionCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const state = useStickySectionCard();
  return (
    <StickySectionCardShell state={state} className={className ?? ""}>
      {children}
    </StickySectionCardShell>
  );
}
