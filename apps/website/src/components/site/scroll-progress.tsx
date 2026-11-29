"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { requestScrollFrame, subscribeScrollFrame } from "./scroll-frame";

/**
 * Sets `--p` (0 → 1) on its element as the page scrolls, once per animation
 * frame (the shared loop in scroll-frame.ts), without re-rendering React. Children animate from it in CSS, e.g.
 * `[transform:translateY(calc(var(--p)*-40px))]`.
 *
 * - `pass`: how far the element has scrolled up past the top of the screen
 *   (0 when its top is at the top, 1 when it has fully left). For the hero.
 * - `enter`: how far it has come up into view (0 when its top is at the bottom
 *   of the screen, 1 when its top reaches `end` of the screen height). For reveals.
 * - `track`: progress through a tall scroll scene with a sticky child: 0 when
 *   its top is at `start` of the screen height, 1 after scrolling its height
 *   minus `hold` screen heights. For pinned sequences.
 *
 * With reduced motion `--p` is fixed at `reduced` (the resting state).
 */
export function ScrollProgress({
  mode,
  end = 0.2,
  start = 1,
  hold = 0.6,
  initial = 0,
  reduced,
  as: Tag = "div",
  scene = false,
  className,
  style,
  children,
}: {
  mode: "pass" | "enter" | "track";
  end?: number;
  start?: number;
  hold?: number;
  /** Server-rendered value, close to where the element is at load, so nothing jumps on hydration. */
  initial?: number;
  reduced: number;
  as?: "div" | "section";
  /**
   * Marks the element as a scroll scene for ProductTour. Its progress is then written as
   * `--scene-p`, a non-inherited property (globals.css) that only ProductTour reads, so a
   * scroll frame doesn't restyle everything inside the scene.
   */
  scene?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const variable = scene ? "--scene-p" : "--p";

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.style.setProperty(variable, String(reduced));
      return;
    }

    // Performance: where the element sits on the page is measured only when layout changes
    // (ResizeObserver callbacks run after layout, so measuring there is free); each frame works
    // from the scroll position that the shared loop reads once (scroll-frame.ts). No layout
    // reads on the scroll path.
    let top = 0;
    let height = 1;
    let written = "";
    const measure = () => {
      const rect = element.getBoundingClientRect();
      top = rect.top + window.scrollY;
      height = Math.max(rect.height, 1);
      requestScrollFrame();
    };
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(element);
    resizeObserver.observe(document.documentElement); // content above it moved
    measure();

    const unsubscribe = subscribeScrollFrame(0, (scrollY, viewport) => {
      const offset = top - scrollY; // the element's top relative to the screen
      const raw =
        mode === "pass"
          ? -offset / height
          : mode === "track"
            ? (viewport * start - offset) / Math.max(height - viewport * hold, 1)
            : (viewport - offset) / Math.max(viewport * (1 - end), 1);
      const value = Math.min(1, Math.max(0, raw)).toFixed(4);
      if (value !== written) {
        written = value;
        element.style.setProperty(variable, value);
      }
    });
    return () => {
      resizeObserver.disconnect();
      unsubscribe();
    };
  }, [mode, end, start, hold, reduced, variable]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      data-scroll-scene={scene ? "" : undefined}
      className={className}
      style={{ [variable]: initial, ...style } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
