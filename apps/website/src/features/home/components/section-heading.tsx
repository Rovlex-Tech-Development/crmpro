import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Section opener: a small pill label, a bold sentence-title and an optional lede. */
export function SectionHeading({
  label,
  title,
  lede,
  center = false,
  className,
}: {
  label: string;
  title: ReactNode;
  lede?: string;
  center?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("nm-reveal max-w-[760px]", center && "mx-auto text-center", className)}>
      <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nm-line)] bg-white px-3 py-1 font-display text-[12.5px] font-semibold text-[var(--nm-emerald)]">
        <span className="size-1.5 rounded-full bg-[var(--nm-emerald)]" />
        {label}
      </span>
      <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.1rem)] leading-[1.08] font-bold tracking-[-0.035em] text-balance [html[lang=ar]_&]:leading-[1.35] [html[lang=ar]_&]:tracking-normal">
        {title}
      </h2>
      {lede && (
        <p className={cn("mt-4 max-w-[34em] text-[17px] leading-relaxed text-pretty text-[var(--nm-text)]", center && "mx-auto")}>{lede}</p>
      )}
    </div>
  );
}
