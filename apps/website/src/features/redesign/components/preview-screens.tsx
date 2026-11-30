"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { IconHandFinger } from "@tabler/icons-react";
import dashboard from "@/assets/product/light/dashboard.jpg";
import deals from "@/assets/product/light/deals.jpg";
import leads from "@/assets/product/light/leads.jpg";
import targets from "@/assets/product/light/targets.jpg";
import today from "@/assets/product/light/today.jpg";
import type { Dictionary } from "@/i18n/get-dictionary";
import { cn } from "@/lib/utils";

const SHOTS = { today, dashboard, leads, deals, targets } as const;

/**
 * Real screens, one at a time: tabs in a segmented capsule, the screen in a browser window
 * (fading in on change), its caption below. Only the chosen screen is in the page, so the
 * others aren't downloaded until asked for. Phones see the screen at a readable width and
 * swipe across it.
 */
export function PreviewScreens({ copy, swipe }: { copy: Dictionary["product"]; swipe: string }) {
  const [active, setActive] = useState(0);
  const tabs = copy.tabs;
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const tab = tabs[active];
  const shot = SHOTS[tab.key as keyof typeof SHOTS];

  const onKey = (event: KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const rtl = document.documentElement.dir === "rtl";
    const next = (active + (rtl ? -step : step) + tabs.length) % tabs.length;
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <div>
      <div className="flex justify-center">
        <div role="tablist" aria-label={copy.label} onKeyDown={onKey} className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-[var(--nm-line)] bg-white p-1 shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
          {tabs.map((item, index) => (
            <button
              key={item.key}
              ref={(node) => {
                refs.current[index] = node;
              }}
              role="tab"
              id={`${id}-tab-${index}`}
              aria-selected={index === active}
              aria-controls={`${id}-panel`}
              tabIndex={index === active ? 0 : -1}
              onClick={() => setActive(index)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 font-display text-[14px] font-semibold transition-colors",
                index === active ? "bg-[var(--nm-ink)] text-white" : "text-[var(--nm-text)] hover:bg-[var(--nm-paper)] hover:text-[var(--nm-ink)]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${active}`} className="mt-8">
        {/* A light plate, so the app's navy sidebar stands out from it. */}
        <div className="relative overflow-hidden rounded-[26px] border border-[#b6eccf] bg-[var(--nm-emerald-soft)] p-2 sm:p-5 lg:p-7">
          <div className="nm-plan pointer-events-none absolute inset-0 [background-size:40px_40px]" />
          <div dir="ltr" className="relative overflow-hidden rounded-[14px] bg-white shadow-[0_30px_70px_-28px_rgb(0_101_70/0.55)] ring-1 ring-[#9fe1cb]">
            <div className="flex h-8 items-center gap-1.5 border-b border-[var(--nm-line)] px-3.5 sm:h-9">
              <span className="size-2.5 rounded-full bg-[#e5e6e9]" />
              <span className="size-2.5 rounded-full bg-[#e5e6e9]" />
              <span className="size-2.5 rounded-full bg-[#e5e6e9]" />
              <span className="mx-auto rounded-md bg-[var(--nm-paper)] px-10 py-0.5 text-[11px] text-[var(--nm-subtle)] max-sm:hidden">
                prime-estates.nomow.app/{tab.key}
              </span>
            </div>
            {/* Phones: the screen at a readable width, to swipe across. */}
            <div className="overflow-x-auto max-sm:[scrollbar-width:none]">
              <Image
                key={tab.key}
                src={shot}
                alt={tab.alt}
                sizes="(max-width: 639px) 900px, (max-width: 1240px) 94vw, 1140px"
                quality={80}
                className="nm-fade-in block h-auto w-full max-sm:w-[900px] max-sm:max-w-none"
              />
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-[46em] text-[16px] leading-relaxed text-pretty text-[var(--nm-text)]">{tab.caption}</p>
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--nm-subtle)] sm:hidden">
            <IconHandFinger className="size-4" stroke={1.7} />
            {swipe}
          </span>
          <span className="rounded-full bg-[var(--nm-gold-soft)] px-3 py-1 text-[12.5px] font-semibold text-[var(--nm-gold-ink)] max-sm:hidden">{copy.sample}</span>
        </div>
      </div>
    </div>
  );
}
