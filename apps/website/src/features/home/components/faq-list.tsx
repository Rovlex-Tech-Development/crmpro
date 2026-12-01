"use client";

import { useId, useState } from "react";
import { IconMinus, IconPlus } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

/**
 * FAQ accordion: questions between hairlines, one answer open at a time. The answer's height
 * eases open (grid rows 0fr → 1fr, so no measuring) while its text fades in; the plus becomes a
 * minus. Each question is a real button with aria-expanded.
 */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="border-t border-[var(--nm-line)]">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <div key={item.q} className="border-b border-[var(--nm-line)]">
            <h3>
              <button
                type="button"
                id={`${id}-q-${index}`}
                aria-expanded={isOpen}
                aria-controls={`${id}-a-${index}`}
                onClick={() => setOpen(isOpen ? null : index)}
                className="group flex w-full items-center gap-6 py-6 text-start font-display text-[17px] leading-[1.6] font-semibold sm:text-[19px]"
              >
                <span className="transition-colors group-hover:text-[var(--nm-emerald)]">{item.q}</span>
                <span
                  className={cn(
                    "ms-auto grid size-9 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                    isOpen ? "border-[var(--nm-emerald)] bg-[var(--nm-emerald)] text-white" : "border-[var(--nm-border)] text-[var(--nm-ink)] group-hover:border-[var(--nm-emerald)] group-hover:text-[var(--nm-emerald)]",
                  )}
                >
                  {isOpen ? (
                    <IconMinus className="size-4" stroke={2} />
                  ) : (
                    <IconPlus className="size-4 transition-transform duration-500 motion-safe:group-hover:rotate-90" stroke={2} />
                  )}
                </span>
              </button>
            </h3>
            <div
              id={`${id}-a-${index}`}
              role="region"
              aria-labelledby={`${id}-q-${index}`}
              className={cn(
                "grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.2,0.7,0.2,1)]",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <p
                  className={cn(
                    "max-w-[38em] pe-14 pb-7 text-[16px] leading-[1.85] text-pretty text-[var(--nm-text)] transition-opacity duration-300",
                    isOpen ? "opacity-100 delay-75" : "opacity-0",
                  )}
                >
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
