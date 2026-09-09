import { useCallback, useEffect, useRef, useState } from "react";
import { carouselActionForKey } from "@/lib/carousel-navigation";

type Options = {
  autoPlay?: boolean;
  interval?: number;
  wheel?: boolean;
  /** تكرار لا نهائي: يتطلب مضاعفة العناصر (نسختان متطابقتان) داخل الحاوية. */
  loop?: boolean;
};

/**
 * كاروسيل أفقي واحد يُعاد استخدامه في كل الأقسام:
 * سحب بالفأرة، لمس، أسهم، عجلة الفأرة، snap، تشغيل تلقائي،
 * إيقاف عند التحويم أو التفاعل، لوحة مفاتيح، ودعم كامل لـ RTL.
 */
export function useHorizontalCarousel({
  autoPlay = false,
  interval = 2200,
  wheel = true,
  loop = false,
}: Options = {}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
  }, []);

  const pauseNow = useCallback(() => {
    clearResumeTimer();
    setPaused(true);
  }, [clearResumeTimer]);

  const pauseTemporarily = useCallback(
    (delay = 5000) => {
      setPaused(true);
      clearResumeTimer();
      resumeTimer.current = setTimeout(() => {
        resumeTimer.current = null;
        setPaused(false);
      }, delay);
    },
    [clearResumeTimer],
  );

  useEffect(
    () => () => {
      clearResumeTimer();
    },
    [clearResumeTimer],
  );

  const step = useCallback(() => {
    const el = ref.current;
    if (!el) return 320;
    const first = el.querySelector<HTMLElement>("[data-slide]");
    const gap = parseFloat(getComputedStyle(el).columnGap || "24") || 24;
    return first ? first.offsetWidth + gap : el.clientWidth * 0.8;
  }, []);

  const updateEdges = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const slides = Array.from(el.querySelectorAll<HTMLElement>("[data-slide]"));
    const containerStart = isRtl(el)
      ? el.getBoundingClientRect().right
      : el.getBoundingClientRect().left;
    const nextIndex = slides.reduce(
      (nearest, slide, index) => {
        const rect = slide.getBoundingClientRect();
        const slideStart = isRtl(el) ? rect.right : rect.left;
        const distance = Math.abs(slideStart - containerStart);
        return distance < nearest.distance ? { distance, index } : nearest;
      },
      { distance: Number.POSITIVE_INFINITY, index: 0 },
    ).index;
    if (nextIndex !== activeIndexRef.current) {
      activeIndexRef.current = nextIndex;
      setActiveIndex(nextIndex);
    }
    setAtStart(!loop && nextIndex === 0);
    setAtEnd(!loop && nextIndex === Math.max(0, slides.length - 1));
  }, [loop]);

  const scrollByDir = useCallback(
    (dir: 1 | -1) => {
      const el = ref.current;
      if (!el) return;
      // dir=1 يعني "التالي" (يسار في RTL)
      el.scrollBy({ left: dir * step() * (isRtl(el) ? -1 : 1), behavior: "smooth" });
      pauseTemporarily();
    },
    [pauseTemporarily, step],
  );

  // تشغيل تلقائي هادئ
  useEffect(() => {
    if (!autoPlay || paused || dragging) return;
    const id = setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      if (!loop && pos > max - 8) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: step() * (isRtl(el) ? -1 : 1), behavior: "smooth" });
    }, interval);
    return () => clearInterval(id);
  }, [autoPlay, paused, dragging, interval, step, loop]);

  // لفّ لا نهائي: القفز الصامت إلى النسخة الأولى عند تجاوز المنتصف
  useEffect(() => {
    const el = ref.current;
    if (!el || !loop) return;
    const onScroll = () => {
      const half = el.scrollWidth / 2;
      if (half < 1) return;
      const pos = Math.abs(el.scrollLeft);
      const rtl = el.scrollLeft < 0;
      if (pos >= half) {
        const prev = el.style.scrollBehavior;
        el.style.scrollBehavior = "auto";
        el.scrollLeft = rtl ? el.scrollLeft + half : el.scrollLeft - half;
        el.style.scrollBehavior = prev;
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [loop]);

  // سحب بالفأرة
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startX = 0;
    let startScroll = 0;
    let active = false;

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      active = true;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      setDragging(true);
      pauseNow();
    };
    const move = (e: PointerEvent) => {
      if (!active) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) el.scrollLeft = startScroll - dx;
    };
    const up = () => {
      if (!active) return;
      active = false;
      setDragging(false);
      pauseTemporarily();
    };

    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [pauseNow, pauseTemporarily]);

  // عجلة الفأرة الأفقية
  useEffect(() => {
    const el = ref.current;
    if (!el || !wheel) return;
    const onWheel = (e: WheelEvent) => {
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const dx = e.deltaX;
      if (Math.abs(dy) <= Math.abs(dx)) return;
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      const goingNext = dy > 0;
      if (!loop && ((goingNext && pos > max - 4) || (!goingNext && pos < 4))) return;
      e.preventDefault();
      el.scrollLeft += dy * (isRtl(el) ? -1 : 1);
      pauseTemporarily();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [wheel, pauseTemporarily, loop]);

  // حواف + لوحة مفاتيح
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    updateEdges();
    el.addEventListener("scroll", updateEdges, { passive: true });
    return () => el.removeEventListener("scroll", updateEdges);
  }, [updateEdges]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const action = carouselActionForKey(e.key, isRtl(el));
    if (action === 0) return;
    e.preventDefault();

    if (action === "start" || action === "end") {
      const slides = el.querySelectorAll<HTMLElement>("[data-slide]");
      const target = action === "start" ? slides[0] : slides[slides.length - 1];
      target?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
      pauseTemporarily();
      return;
    }

    scrollByDir(action);
  };

  return {
    ref,
    next: () => scrollByDir(1),
    prev: () => scrollByDir(-1),
    atStart,
    atEnd,
    activeIndex,
    dragging,
    onKeyDown,
    hoverProps: {
      onMouseEnter: pauseNow,
      onMouseLeave: () => pauseTemporarily(1800),
      onFocusCapture: pauseNow,
      onBlurCapture: (event: React.FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          pauseTemporarily(1800);
        }
      },
    },
  };
}

function isRtl(el: HTMLElement) {
  return getComputedStyle(el).direction === "rtl";
}
