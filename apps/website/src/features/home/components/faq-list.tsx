"use client";

import { useId, useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

/**
 * FAQ accordion: one answer open at a time (opening one closes the other). The answer's
 * height eases open and shut (grid rows 0fr → 1fr, so no measuring) while its text fades and
 * rises in; the plus turns into a cross. Each question is a real button with aria-expanded.
 */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const isOpen = open === index;
        return (
          <div
            key={item.q}
            className={cn(
              "rounded-2xl border bg-white transition-[border-color,box-shadow] duration-300",
              isOpen ? "border-[var(--nm-border)] shadow-[0_14px_34px_-20px_rgb(15_23_42/0.35)]" : "border-[var(--nm-line)]",
            )}
          >
            <h3>
              <button
                type="button"
                id={`${id}-q-${index}`}
                aria-expanded={isOpen}
                aria-controls={`${id}-a-${index}`}
                onClick={() => setOpen(isOpen ? null : index)}
                className="flex w-full items-center gap-4 px-5 py-4.5 text-start font-display text-[16.5px] font-semibold"
              >
                {item.q}
                <span
                  className={cn(
                    "ms-auto grid size-8 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)]",
                    isOpen ? "rotate-45 bg-[var(--nm-emerald)] text-white" : "bg-[var(--nm-paper)] text-[var(--nm-ink)]",
                  )}
                >
                  <IconPlus className="size-4" stroke={2.2} />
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
                    "px-5 pb-5 text-[15.5px] leading-relaxed text-pretty text-[var(--nm-text)] transition-[opacity,transform] duration-300",
                    isOpen ? "translate-y-0 opacity-100 delay-75" : "-translate-y-1.5 opacity-0",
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
