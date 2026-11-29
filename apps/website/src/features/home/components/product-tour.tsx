"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserFrame } from "@/components/site/product-shot";
import { requestScrollFrame, subscribeScrollFrame } from "@/components/site/scroll-frame";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";
import { DashboardMock, TOUR_ZOOM, type DashboardFocus } from "./dashboard-mock";

/**
 * The pinned product scene's content: the coded dashboard, flattening from 3D as
 * it pins, then a guided tour scrubbed by scroll.
 *
 * Everything is continuous, not stepped: each animation frame this component
 * eases its own position toward the scene's scroll progress (light inertia, so a
 * jumpy wheel still glides) and writes the results straight onto the elements that use
 * them (non-inherited properties, so a frame restyles only those):
 *   --e            on the dashboard frame: 0 → 1, tilted to flat
 *   --q            on each assembling part ([data-assemble]): 0 → 1, sliding into place
 *   --tour --focus on each spotlit region ([data-spot]): how much "tour mode" is on
 *                  (dimming the rest), and how much that region is in focus
 *   --f            on each caption: its step's focus (plateau with soft shoulders)
 *   --zx --zy --zs on the zoom ([data-zoom]) and the scene glow: where the view zooms
 *                  (origin in %, scale), panning between steps with a slight pull-back
 *                  in the middle, like a camera.
 *
 * Timeline (p): 0 → 0.28 flatten and assemble; tour from 0.32, four steps of 0.15;
 * whole dashboard again from 0.92. Reduced motion: no tour, everything in place.
 */

const STEPS: DashboardFocus[] = ["attention", "overdue", "stuck", "money"];
const TOUR_START = 0.32;
const STEP_LENGTH = 0.15;
const SMOOTHING = 0.14; // share of the remaining distance covered per frame

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const x = clamp01(value);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Zoom keyframes: neutral before the tour, one per step centre, neutral after. */
const NEUTRAL = { x: 50, y: 50, s: 1 };
const KEYS = [
  { t: -0.35, ...NEUTRAL },
  ...STEPS.map((step, index) => ({ t: index + 0.5, ...TOUR_ZOOM[step] })),
  { t: STEPS.length + 0.35, ...NEUTRAL },
];

function zoomAt(t: number) {
  if (t <= KEYS[0].t) return NEUTRAL;
  for (let i = 0; i < KEYS.length - 1; i += 1) {
    const a = KEYS[i];
    const b = KEYS[i + 1];
    if (t <= b.t) {
      // Hold on each step for its middle, then pan (eased) to the next one.
      const span = b.t - a.t;
      const e = smooth(((t - a.t) / span - 0.3) / 0.4);
      const pullBack = a.s > 1 && b.s > 1 ? 0.1 * Math.sin(Math.PI * e) : 0;
      return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), s: lerp(a.s, b.s, e) - pullBack };
    }
  }
  return NEUTRAL;
}

/** Captions sit opposite where the view zooms. */
const CAPTION_PLACE = [
  "sm:bottom-[8%] sm:left-[3%]",
  "sm:top-[30%] sm:right-[3%]",
  "sm:top-[30%] sm:left-[3%]",
  "sm:top-[16%] sm:right-[3%]",
];

export function ProductTour({ copy, label }: { copy: Dictionary["hero"]["tour"]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    const scene = element?.closest<HTMLElement>("[data-scroll-scene]");
    if (!element || !scene) return;

    // Everything this scene animates, each written directly (non-inherited properties, see
    // globals.css): a frame restyles these few elements instead of the whole dashboard.
    const all = (selector: string) => [...scene.querySelectorAll<HTMLElement>(selector)];
    const tilt = element.querySelector<HTMLElement>("[data-tilt]");
    const parts = all("[data-assemble]").map((part) => {
      const [from, to] = (part.dataset.assemble ?? "0,1").split(",").map(Number);
      return { part, from, to };
    });
    const spots = all("[data-spot]").map((spot) => ({ spot, index: spot.dataset.spot === "none" ? -1 : Number(spot.dataset.spot) }));
    const dims = all("[data-dim]");
    const zoomed = all("[data-zoom], [data-scene-glow]");
    const captions = all("[data-caption]");
    const fade = scene.querySelector<HTMLElement>("[data-scene-fade]");
    const last = new Map<string, string>();
    const write = (target: HTMLElement | null, name: string, value: string, key: string) => {
      if (!target || last.get(key) === value) return;
      last.set(key, value);
      target.style.setProperty(name, value);
    };

    // Reduced motion: no tour, everything in place.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      write(tilt, "--e", "1", "e");
      parts.forEach(({ part }, i) => write(part, "--q", "1", `q${i}`));
      write(fade, "opacity", "1", "fade");
      return;
    }

    let running = false;
    let current = Number.NaN;
    let written = Number.NaN;
    let moving = false;

    // Performance: runs in the page's shared scroll loop (scroll-frame.ts), after ScrollProgress
    // has written the scene's --scene-p, and only while the eased position is still moving toward
    // the scroll position; once settled it sleeps until the next scroll or resize.
    const tick = () => {
      if (!running) return false;
      const target = Number.parseFloat(scene.style.getPropertyValue("--scene-p")) || 0;
      current = Number.isNaN(current) ? target : current + (target - current) * SMOOTHING;
      const settled = Math.abs(target - current) < 0.0004;
      if (settled) current = target;
      // While moving, the zoom is a GPU layer (no repaint per frame); settled, it re-renders crisply.
      if (moving === settled) {
        moving = !settled;
        scene.toggleAttribute("data-moving", moving);
      }
      if (current === written) return false; // nothing changed: write nothing, schedule nothing
      written = current;

      const t = (current - TOUR_START) / STEP_LENGTH; // tour position, steps 0..4
      const tour = (smooth((t + 0.35) / 0.55) * (1 - smooth((t - STEPS.length + 0.2) / 0.55))).toFixed(3);
      // Each step holds full focus in its middle and cross-fades with its neighbours at the
      // boundary (both at half strength there), so there is never a moment with nothing in focus.
      const focus = STEPS.map((_, index) => smooth(clamp01((0.62 - Math.abs(t - (index + 0.5))) / 0.24)).toFixed(3));
      const zoom = zoomAt(t);

      write(tilt, "--e", clamp01(current / 0.28).toFixed(4), "e");
      parts.forEach(({ part, from, to }, i) => write(part, "--q", clamp01((current - from) / (to - from)).toFixed(4), `q${i}`));
      write(fade, "opacity", clamp01((current - 0.12) * 5).toFixed(3), "fade");
      spots.forEach(({ spot, index }, i) => {
        write(spot, "--tour", tour, `t${i}`);
        write(spot, "--focus", index < 0 ? "0" : focus[index], `s${i}`);
      });
      dims.forEach((dim, i) => write(dim, "--tour", tour, `d${i}`));
      zoomed.forEach((target, i) => {
        write(target, "--zx", zoom.x.toFixed(2), `x${i}`);
        write(target, "--zy", zoom.y.toFixed(2), `y${i}`);
        write(target, "--zs", zoom.s.toFixed(4), `z${i}`);
      });
      captions.forEach((caption, i) => write(caption, "--f", focus[Number(caption.dataset.caption)] ?? "0", `c${i}`));

      const index = Math.round(t - 0.5);
      const next = t > 0 && t < STEPS.length && index >= 0 && index < STEPS.length ? index : null;
      setActive((previous) => (previous === next ? previous : next));

      return !settled;
    };
    const observer = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      requestScrollFrame();
    });
    observer.observe(scene);
    const unsubscribe = subscribeScrollFrame(1, tick);
    return () => {
      observer.disconnect();
      unsubscribe();
      running = false;
    };
  }, []);

  return (
    <div ref={ref} className="hero-rise-in relative">
      <div
        data-tilt
        className="origin-top will-change-transform [transform:rotateX(calc((1-var(--e))*30deg))_scale(calc(0.84+var(--e)*0.16))]"
      >
        <BrowserFrame className="[box-shadow:0_-30px_90px_-30px_rgb(0_0_0/0.55),0_30px_110px_-10px_rgb(0_132_91/0.26)]">
          <DashboardMock label={label} assemble focus={active === null ? null : STEPS[active]} />
        </BrowserFrame>
      </div>

      {/* Captions: all four, cross-fading with the focus (stacked in one cell on phones). */}
      <div className="mt-3 grid sm:contents">
        {copy.steps.map((caption, step) => (
          <div
            key={caption.title}
            data-caption={step}
            aria-hidden={active !== step}
            className={cn(
              "z-20 [grid-area:1/1] rounded-2xl border border-white/50 bg-card/95 p-5 shadow-frame sm:absolute sm:w-[min(360px,34%)] dark:border-white/10",
              "[opacity:var(--f)] [transform:translate3d(0,calc((1-var(--f))*18px),0)]",
              active !== step && "pointer-events-none",
              CAPTION_PLACE[step],
            )}
          >
            <div className="eyebrow flex items-center gap-2 text-primary">
              <span className="tabular-nums" dir="ltr">
                {String(step + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")}
              </span>
              <span className="font-normal text-subtle-foreground">· {copy.label}</span>
            </div>
            <div className="mt-2 font-display text-xl leading-snug font-semibold">{caption.title}</div>
            <p className="mt-1.5 text-[15px] text-pretty text-muted-foreground">{caption.text}</p>
            <div className="mt-4 flex gap-1.5" aria-hidden="true">
              {STEPS.map((name, index) => (
                <span key={name} className={cn("h-1 rounded-full", index === step ? "w-6 bg-primary" : "w-1.5 bg-border")} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
