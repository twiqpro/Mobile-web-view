"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type NewsItem = {
  id: string;
  title: string;
  summary: string;
  imageUrl: string;
  source: string;
  date: string;
};

const STACK_WIDTH = 285;
const STACK_HEIGHT = 486;
const STACK_TOP_EXTRA = 40;

/** Distance (px) to commit swipe without velocity */
const DIST_THRESHOLD = 88;
/** Velocity (px/ms) above which we commit even under distance threshold */
const VEL_THRESHOLD = 0.42;
/** Rubber-band: drag beyond this (px) gets damped */
const RUBBER_MAX = STACK_WIDTH * 0.55;
const RUBBER_FACTOR = 0.22;

/** Spring-like settle (slight overshoot on snap-back) */
const SPRING =
  "cubic-bezier(0.34, 1.22, 0.32, 1.02)" as const;
const SPRING_MS = 380;
const EXIT_MS = 320;

function rubberBand(delta: number): number {
  const a = Math.abs(delta);
  if (a <= RUBBER_MAX) {
    return delta;
  }
  const sign = Math.sign(delta);
  const excess = a - RUBBER_MAX;
  return sign * (RUBBER_MAX + excess * RUBBER_FACTOR);
}

function CardFace({ item }: { item: NewsItem }) {
  return (
    <>
      <img
        src={item.imageUrl}
        alt=""
        className="h-[178px] w-full shrink-0 object-cover select-none"
        draggable={false}
      />
      <div className="flex min-h-0 flex-1 flex-col space-y-3 overflow-hidden p-5 text-[#1b1a1f]">
        <h2 className="line-clamp-4 text-[18px] font-bold leading-[1.25] tracking-[-0.01em]">
          {item.title}
        </h2>
        <p className="line-clamp-5 text-[15px] leading-[1.22]">{item.summary}</p>
        <div className="mt-auto flex items-center justify-between text-xs text-[#666270]">
          <span>Source: {item.source}</span>
          <span>{item.date}</span>
        </div>
      </div>
    </>
  );
}

type Sample = { t: number; x: number };

function useVelocityTracker() {
  const samples = useRef<Sample[]>([]);

  const push = useCallback((x: number) => {
    const t = performance.now();
    const arr = samples.current;
    arr.push({ t, x });
    if (arr.length > 10) {
      arr.splice(0, arr.length - 8);
    }
  }, []);

  const velocity = useCallback((): number => {
    const arr = samples.current;
    if (arr.length < 2) {
      return 0;
    }
    const a = arr[arr.length - 1]!;
    const b = arr[0]!;
    const dt = a.t - b.t;
    if (dt < 1) {
      return 0;
    }
    return (a.x - b.x) / dt;
  }, []);

  const reset = useCallback(() => {
    samples.current = [];
  }, []);

  return { push, velocity, reset };
}

export function NewsCarousel() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  /** Live horizontal drag offset of the top card (px) */
  const [dragX, setDragX] = useState(0);
  /** none while dragging; spring when snapping; exit when flying off */
  const [dragTransition, setDragTransition] = useState<string>("none");
  const [isDragging, setIsDragging] = useState(false);

  const deckRef = useRef<HTMLDivElement>(null);
  const pointerStartX = useRef(0);
  const pointerId = useRef<number | null>(null);
  const { push: pushSample, velocity: getVelocity, reset: resetSamples } =
    useVelocityTracker();

  const exitTargetRef = useRef<"next" | "prev" | "snap" | null>(null);

  useEffect(() => {
    async function loadNews() {
      try {
        setIsLoading(true);
        const response = await fetch("/api/fin-news", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Failed to load news cards");
        }
        const data = (await response.json()) as { items: NewsItem[] };
        setItems(data.items ?? []);
      } catch (fetchError) {
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Unable to fetch news cards",
        );
      } finally {
        setIsLoading(false);
      }
    }

    void loadNews();
  }, []);

  const n = items.length;
  const a = n > 0 ? ((activeIndex % n) + n) % n : 0;

  const stack = useMemo(() => {
    if (n === 0) {
      return {
        front: null as NewsItem | null,
        d1: null as NewsItem | null,
        d2: null as NewsItem | null,
        d3: null as NewsItem | null,
        prev: null as NewsItem | null,
        showD1: false,
        showD2: false,
        showD3: false,
        showPrev: false,
      };
    }
    const front = items[a];
    const d1 = n > 1 ? items[(a + 1) % n] : null;
    const d2 = n > 2 ? items[(a + 2) % n] : null;
    const d3 = n > 3 ? items[(a + 3) % n] : null;
    const prevIdx = (a - 1 + n) % n;
    const prev = n > 1 ? items[prevIdx] : null;
    const showD1 = Boolean(d1);
    const showD2 = Boolean(d2);
    const showD3 = Boolean(d3);
    const showPrev =
      Boolean(prev) &&
      prev!.id !== d1?.id &&
      prev!.id !== d2?.id &&
      prev!.id !== d3?.id;

    return {
      front,
      d1,
      d2,
      d3,
      prev,
      showD1,
      showD2,
      showD3,
      showPrev,
    };
  }, [items, a, n]);

  const finishExit = useCallback(() => {
    const target = exitTargetRef.current;
    exitTargetRef.current = null;
    setDragTransition("none");
    setDragX(0);

    if (target === "next" && n > 0) {
      setActiveIndex((i) => (i + 1) % n);
    } else if (target === "prev" && n > 0) {
      setActiveIndex((i) => (i - 1 + n) % n);
    }
  }, [n]);

  const startFlyOff = useCallback(
    (dir: "next" | "prev") => {
      exitTargetRef.current = dir;
      setDragTransition(`transform ${EXIT_MS}ms ${SPRING}`);
      /* Next: swipe LTR → card exits right. Prev: swipe RTL → card exits left. */
      setDragX(dir === "next" ? STACK_WIDTH * 2.2 : -STACK_WIDTH * 2.2);
    },
    [],
  );

  const startSnapBack = useCallback(() => {
    setDragTransition(`transform ${SPRING_MS}ms ${SPRING}`);
    exitTargetRef.current = "snap";
    setDragX(0);
  }, []);

  const onFrontTransitionEnd = useCallback(
    (e: React.TransitionEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget || e.propertyName !== "transform") {
        return;
      }
      if (exitTargetRef.current === "snap") {
        exitTargetRef.current = null;
        setDragTransition("none");
        return;
      }
      if (exitTargetRef.current === "next" || exitTargetRef.current === "prev") {
        finishExit();
      }
    },
    [finishExit],
  );

  const resolveRelease = useCallback(
    (rawDrag: number) => {
      const v = getVelocity();
      const distRtl = rawDrag < -DIST_THRESHOLD;
      const distLtr = rawDrag > DIST_THRESHOLD;
      const velRtl = v < -VEL_THRESHOLD;
      const velLtr = v > VEL_THRESHOLD;

      /* LTR swipe / velocity → next. RTL → previous (needs another card). */
      if ((distLtr || velLtr) && !(distRtl || velRtl)) {
        startFlyOff("next");
        return;
      }
      if ((distRtl || velRtl) && !(distLtr || velLtr)) {
        if (n > 1) {
          startFlyOff("prev");
        } else {
          startSnapBack();
        }
        return;
      }
      if ((distRtl || velRtl) && (distLtr || velLtr)) {
        if (Math.abs(v) < 0.01) {
          startSnapBack();
        } else {
          startFlyOff(v < 0 ? "prev" : "next");
        }
        return;
      }
      startSnapBack();
    },
    [getVelocity, n, startFlyOff, startSnapBack],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (n <= 1 || e.button !== 0) {
        return;
      }
      pointerId.current = e.pointerId;
      pointerStartX.current = e.clientX;
      resetSamples();
      pushSample(e.clientX);
      setIsDragging(true);
      setDragTransition("none");
      setDragX(0);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [n, pushSample, resetSamples],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging || pointerId.current !== e.pointerId) {
        return;
      }
      const raw = e.clientX - pointerStartX.current;
      pushSample(e.clientX);
      setDragX(rubberBand(raw));
    },
    [isDragging, pushSample],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (pointerId.current !== e.pointerId) {
        return;
      }
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      pointerId.current = null;
      setIsDragging(false);
      pushSample(e.clientX);
      const raw = e.clientX - pointerStartX.current;
      resolveRelease(raw);
    },
    [pushSample, resolveRelease],
  );

  const onPointerCancel = useCallback((e: React.PointerEvent) => {
    if (pointerId.current !== e.pointerId) {
      return;
    }
    pointerId.current = null;
    setIsDragging(false);
    startSnapBack();
  }, [startSnapBack]);

  /** Depth stack follows finger when dragging LTR (toward next). */
  const pullNext = useMemo(() => {
    if (dragX <= 0) {
      return 0;
    }
    return Math.min(1, dragX / (DIST_THRESHOLD * 1.35));
  }, [dragX]);

  /** Previous card peeks when dragging RTL. */
  const pullPrev = useMemo(() => {
    if (dragX >= 0) {
      return 0;
    }
    return Math.min(1, Math.abs(dragX) / (DIST_THRESHOLD * 1.35));
  }, [dragX]);

  const rotDeg = dragX * 0.065;

  if (isLoading) {
    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-2xl bg-[#f4edf9]/10 p-8 text-sm text-[#f3e8f6]/70"
        style={{ width: STACK_WIDTH, height: STACK_HEIGHT }}
      >
        Loading cards…
      </div>
    );
  }

  if (error || n === 0 || !stack.front) {
    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-2xl bg-[#f4edf9]/10 p-8 text-sm text-[#f3e8f6]/70"
        style={{ width: STACK_WIDTH, height: STACK_HEIGHT }}
      >
        {error ?? "No cards available."}
      </div>
    );
  }

  const { front, d1, d2, d3, prev, showD1, showD2, showD3, showPrev } = stack;

  const midScale = 0.93 + 0.07 * pullNext;
  const midY = -14 + 14 * pullNext;
  const backScale = 0.88 + 0.06 * pullNext;
  const backY = -28 + 14 * pullNext;
  const deepScale = 0.84 + 0.06 * pullNext;
  const deepY = -40 + 16 * pullNext;

  const transitionUnder = isDragging
    ? "none"
    : `transform ${SPRING_MS}ms ${SPRING}, opacity ${SPRING_MS}ms ${SPRING}`;

  return (
    <div
      className={`flex w-full shrink-0 flex-col items-center${n > 1 ? " -mb-10" : ""}`}
    >
      <div
        ref={deckRef}
        className="relative touch-none select-none"
        style={{
          width: STACK_WIDTH,
          height: STACK_HEIGHT + (n > 1 ? STACK_TOP_EXTRA : 0),
          perspective: 1200,
          touchAction: "none",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        {/* Depth 3 — farthest */}
        {showD3 && d3 && (
          <div
            className="absolute left-1/2 overflow-hidden rounded-2xl bg-[#f4edf9] will-change-transform"
            style={{
              width: STACK_WIDTH,
              height: STACK_HEIGHT,
              top: 42,
              zIndex: 5,
              opacity: 0.78,
              transform: `translateX(-50%) translateY(${deepY}px) scale(${deepScale})`,
              transformOrigin: "center bottom",
              transition: transitionUnder,
            }}
          >
            <div className="flex h-full flex-col">
              <CardFace item={d3} />
            </div>
          </div>
        )}

        {/* Depth 2 */}
        {showD2 && d2 && (
          <div
            className="absolute left-1/2 overflow-hidden rounded-2xl bg-[#f4edf9] will-change-transform"
            style={{
              width: STACK_WIDTH,
              height: STACK_HEIGHT,
              top: 28,
              zIndex: 10,
              opacity: 0.85,
              transform: `translateX(-50%) translateY(${backY}px) scale(${backScale})`,
              transformOrigin: "center bottom",
              transition: transitionUnder,
            }}
          >
            <div className="flex h-full flex-col">
              <CardFace item={d2} />
            </div>
          </div>
        )}

        {/* Depth 1 */}
        {showD1 && d1 && (
          <div
            className="absolute left-1/2 overflow-hidden rounded-2xl bg-[#f4edf9] will-change-transform"
            style={{
              width: STACK_WIDTH,
              height: STACK_HEIGHT,
              top: 14,
              zIndex: 15,
              opacity: 0.92,
              transform: `translateX(-50%) translateY(${midY}px) scale(${midScale})`,
              transformOrigin: "center bottom",
              transition: transitionUnder,
            }}
          >
            <div className="flex h-full flex-col">
              <CardFace item={d1} />
            </div>
          </div>
        )}

        {/* Previous card — sits under front, revealed on left-drag */}
        {showPrev && prev && (
          <div
            className="absolute left-1/2 top-0 overflow-hidden rounded-2xl bg-[#f4edf9] will-change-transform"
            style={{
              width: STACK_WIDTH,
              height: STACK_HEIGHT,
              zIndex: 22,
              opacity: 0.88 + 0.12 * pullPrev,
              transform: `translateX(calc(-50% + ${6 - pullPrev * 4}px)) translateY(${2 + pullPrev * 2}px) scale(${0.96 - pullPrev * 0.02})`,
              transformOrigin: "center center",
              transition: transitionUnder,
            }}
          >
            <div className="flex h-full flex-col">
              <CardFace item={prev} />
            </div>
          </div>
        )}

        {/* Front — follows finger */}
        <div
          className="absolute left-1/2 top-0 overflow-hidden rounded-2xl bg-[#f4edf9] will-change-transform"
          style={{
            width: STACK_WIDTH,
            height: STACK_HEIGHT,
            zIndex: 30,
            transform: `translateX(calc(-50% + ${dragX}px)) translateY(0) rotate(${rotDeg}deg)`,
            transformOrigin: "center center",
            transition: dragTransition,
          }}
          onTransitionEnd={onFrontTransitionEnd}
        >
          <div className="flex h-full flex-col">
            <CardFace item={front} />
          </div>
        </div>
      </div>
    </div>
  );
}
