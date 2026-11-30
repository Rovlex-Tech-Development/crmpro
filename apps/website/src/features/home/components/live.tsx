"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Plays its children's CSS animations only while they're on screen: sets `data-live` when
 * the element is in view, and `app/site.css` pauses every `.nm-anim` inside it otherwise.
 * No per-frame JavaScript; the browser runs the animations (opacity and transform only).
 */
export function Live({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => element.toggleAttribute("data-live", entry.isIntersecting), {
      rootMargin: "80px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("nm-scope", className)}>
      {children}
    </div>
  );
}
