import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { IconArrowRight } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

/** The page's content width: 1248px wide, with the gutters the phone needs. */
export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1312px] px-5 sm:px-8", className)}>{children}</div>;
}

/** "01 — The challenge": the section's number in emerald, a short rule, and its name. */
export function SectionLabel({ num, label, dark = false }: { num?: string; label: string; dark?: boolean }) {
  return (
    <p className="flex items-center gap-3 text-[15px] font-medium">
      {num && <span className={cn("nm-num font-semibold", dark ? "text-[var(--nm-mint)]" : "text-[var(--nm-emerald)]")}>{num}</span>}
      <span aria-hidden="true" className={cn("h-px w-6", dark ? "bg-[var(--nm-mint)]" : "bg-[var(--nm-emerald)]")} />
      <span className={dark ? "text-white/60" : "text-[var(--nm-text)]"}>{label}</span>
    </p>
  );
}

/**
 * A section's opening: the label and a two-line title on the start side, and a short paragraph on
 * the end side, sitting on the title's last line. Stacks on phones.
 */
export function SectionHead({
  num,
  label,
  line1,
  line2,
  text,
  dark = false,
  id,
}: {
  num?: string;
  label: string;
  line1: string;
  line2?: string;
  text?: ReactNode;
  dark?: boolean;
  id?: string;
}) {
  return (
    <div className="nm-reveal grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
      <div>
        <SectionLabel num={num} label={label} dark={dark} />
        <h2
          id={id}
          className={cn(
            "mt-5 font-display text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.15] rtl:leading-[1.42] font-semibold tracking-display text-balance",
            dark ? "text-white" : "text-[var(--nm-ink)]",
          )}
        >
          {line1}
          {line2 && (
            <>
              <br />
              {line2}
            </>
          )}
        </h2>
      </div>
      {text && (
        <p className={cn("max-w-[30em] text-[17px] leading-[1.8] text-pretty lg:pb-3 lg:text-[19px]", dark ? "text-white/60" : "text-[var(--nm-text)]")}>
          {text}
        </p>
      )}
    </div>
  );
}

/** A phone: a near-black frame around a real app screenshot. */
export function Phone({
  src,
  alt,
  className,
  sizes = "(max-width: 640px) 46vw, 300px",
  priority = false,
  dark = false,
}: {
  src: StaticImageData;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[15%/7%] p-[2.6%] shadow-[0_30px_60px_-24px_rgb(3_17_12/0.35)]",
        dark ? "bg-[#1b2420] ring-1 ring-white/12" : "bg-[#101413]",
        className,
      )}
    >
      <Image src={src} alt={alt} sizes={sizes} priority={priority} placeholder="blur" className="block h-auto w-full rounded-[13%/6%]" />
    </div>
  );
}

/** The main action: emerald, with an arrow that points the way the page reads. */
export function PrimaryLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      className={cn(
        "group inline-flex items-center gap-3 rounded-xl bg-[var(--nm-emerald)] px-6 py-4 font-display text-[16px] font-semibold text-white transition-[background-color,box-shadow,transform] duration-300 hover:bg-[var(--nm-emerald-hover)] hover:shadow-[0_14px_30px_-12px_rgb(0_132_91/0.55)] motion-safe:hover:-translate-y-0.5 sm:text-[17px]",
        className,
      )}
    >
      {children}
      <IconArrowRight className="flip-rtl size-5 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" stroke={2} />
    </a>
  );
}

/** A quiet text link, underlined by a hairline. */
export function TextLink({ href, children, dark = false }: { href: string; children: ReactNode; dark?: boolean }) {
  return (
    <a
      href={href}
      className={cn(
        "inline-block border-b-[1.5px] pb-1 font-display text-[16px] font-semibold transition-colors sm:text-[17px]",
        dark ? "border-white/60 text-white hover:border-white" : "border-[var(--nm-ink)] text-[var(--nm-ink)] hover:border-[var(--nm-emerald)] hover:text-[var(--nm-emerald)]",
      )}
    >
      {children}
    </a>
  );
}

/** "Sample data": the label every product screenshot carries (docs/website/README.md, Copy). */
export function SampleTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] text-[var(--nm-subtle)]", className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--nm-subtle)]/60" />
      {children}
    </span>
  );
}
