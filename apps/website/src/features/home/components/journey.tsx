import type { ReactNode } from "react";
import {
  IconBrandFacebook,
  IconCalendarEvent,
  IconClockHour4,
  IconPhoneOutgoing,
  IconUser,
} from "@tabler/icons-react";
import type { LandingCopy } from "@/features/home/landing-copy";
import { cn } from "@/lib/utils";
import { Container, SampleTag, SectionHead } from "./parts";

type Copy = LandingCopy["journey"];
type Panels = Copy["panels"];

/**
 * The client journey (docs/website/README.md, Page): one client from the ad to the contract, set
 * as a schedule. Each row is the time it happened, what happened, and what the team sees in Nomow
 * at that moment. A line runs down the times and draws itself as the rows scroll by.
 */
export function Journey({ copy, sample }: { copy: Copy; sample: string }) {
  return (
    <section id="journey" aria-labelledby="journey-title" className="scroll-mt-20 bg-white py-24 lg:py-36">
      <Container>
        <SectionHead id="journey-title" num="02" label={copy.label} line1={copy.titleLine1} line2={copy.titleLine2} text={copy.text} />

        <div className="mt-14 flex justify-end lg:mt-20">
          <SampleTag>{sample}</SampleTag>
        </div>
        <ol className="relative mt-4">
          {/* The line, on the times' edge; it draws down as the schedule scrolls (app/site.css). */}
          <div aria-hidden="true" className="absolute inset-y-0 start-[7px] w-px bg-[var(--nm-line)] lg:start-[200px]">
            <div className="nm-draw h-full w-full bg-[var(--nm-emerald)]" />
          </div>

          {copy.steps.map((step, index) => {
            const last = index === copy.steps.length - 1;
            return (
              <li
                key={step.title}
                className="nm-reveal group relative grid gap-5 border-t border-[var(--nm-line)] py-10 ps-10 lg:grid-cols-[168px_minmax(0,1fr)_minmax(0,440px)] lg:gap-x-16 lg:py-14 lg:ps-0"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute start-0 top-[46px] size-[15px] rounded-full border-2 border-[var(--nm-emerald)] transition-[background-color,transform] duration-300 group-hover:bg-[var(--nm-emerald)] motion-safe:group-hover:scale-125 lg:start-[193px] lg:top-[62px]",
                    last ? "bg-[var(--nm-emerald)]" : "bg-white",
                  )}
                />
                <p className="leading-tight">
                  <span className="nm-num text-[26px] font-semibold text-[var(--nm-ink)] transition-colors duration-300 group-hover:text-[var(--nm-emerald)] lg:text-[32px]">{step.time}</span>{" "}
                  <span className="text-[15px] font-medium text-[var(--nm-text)]">{step.period}</span>
                  <span className="mt-1.5 block text-[14px] text-[var(--nm-subtle)]">{step.day}</span>
                </p>
                <div className="lg:pt-1">
                  <p className="nm-num text-[13px] font-semibold text-[var(--nm-emerald)]">{String(index + 1).padStart(2, "0")}</p>
                  <h3 className="mt-2 font-display text-[21px] leading-[1.5] font-semibold lg:text-[24px]">{step.title}</h3>
                  <p className="mt-2 max-w-[30em] text-[16px] leading-[1.8] text-pretty text-[var(--nm-text)] lg:text-[17px]">{step.text}</p>
                </div>
                <div aria-hidden="true" className="transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-safe:group-hover:-translate-y-1.5 lg:pt-1">
                  <Panel index={index} p={copy.panels} />
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/** What the team sees in Nomow at each step: a small, plain card. */
function Panel({ index, p }: { index: number; p: Panels }) {
  switch (index) {
    case 0:
      return (
        <Card>
          <Chip tone="blue">
            <IconBrandFacebook className="size-3.5" stroke={2} />
            {p.source}
          </Chip>
          <p className="mt-4 font-display text-[17px] font-semibold">{p.client}</p>
          <p className="mt-1 text-[14px] text-[var(--nm-text)]">{p.clientMeta}</p>
        </Card>
      );
    case 1:
      return (
        <Card>
          <p className="text-[12.5px] text-[var(--nm-subtle)]">{p.ownerLabel}</p>
          <div className="mt-2 flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--nm-emerald-soft)] text-[var(--nm-emerald)]">
              <IconUser className="size-5" stroke={1.8} />
            </span>
            <span className="leading-tight">
              <span className="block font-display text-[16px] font-semibold">{p.owner}</span>
              <span className="mt-0.5 block text-[13px] text-[var(--nm-text)]">{p.ownerRole}</span>
            </span>
          </div>
          <p className="mt-4 flex items-center gap-2 rounded-lg bg-[var(--nm-paper)] px-3 py-2.5 text-[13.5px] text-[var(--nm-ink-2)]">
            <IconClockHour4 className="size-4 shrink-0 text-[var(--nm-emerald)]" stroke={1.8} />
            {p.sla}
          </p>
        </Card>
      );
    case 2:
      return (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2.5 text-[14px] font-medium">
              <span className="grid size-8 place-items-center rounded-full bg-[var(--nm-emerald-soft)] text-[var(--nm-emerald)]">
                <IconPhoneOutgoing className="size-4" stroke={1.8} />
              </span>
              {p.call}
            </span>
            <Chip tone="emerald">{p.result}</Chip>
          </div>
          <div className="mt-4 border-t border-[var(--nm-line)] pt-4">
            <p className="text-[13px] text-[var(--nm-subtle)]">{p.next}</p>
            <p className="mt-1 flex items-center gap-2 font-display text-[15.5px] font-semibold">
              <IconCalendarEvent className="size-4 text-[var(--nm-emerald)]" stroke={1.8} />
              {p.nextWhen}
            </p>
          </div>
        </Card>
      );
    case 3:
      return (
        <Card>
          <p className="text-[13px] text-[var(--nm-subtle)]">{p.plan}</p>
          <div className="mt-3 flex items-stretch gap-4 rounded-xl border border-[var(--nm-line)] p-3.5">
            <span className="nm-num shrink-0 pt-0.5 text-[14px] font-semibold text-[var(--nm-emerald)]">{p.visitTime}</span>
            <span className="border-s border-[var(--nm-line)] ps-4 leading-tight">
              <span className="block font-display text-[15.5px] font-semibold">{p.visit}</span>
              <span className="mt-1 block text-[13px] text-[var(--nm-text)]">{p.visitMeta}</span>
            </span>
          </div>
        </Card>
      );
    case 4:
      return (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-[15.5px] font-semibold">{p.unit}</p>
            <Chip tone="amber">{p.reserved}</Chip>
          </div>
          <p className="mt-4 flex items-baseline gap-2">
            <span className="nm-num text-[28px] leading-none font-semibold">{p.price}</span>
            <span className="text-[14px] text-[var(--nm-text)]">{p.currency}</span>
          </p>
          <p className="mt-2 text-[13.5px] text-[var(--nm-text)]">{p.terms}</p>
        </Card>
      );
    default:
      return (
        <Card className="border-[var(--nm-emerald)]/40">
          <p className="text-[13px] text-[var(--nm-subtle)]">{p.commission}</p>
          <p className="nm-num mt-1 text-[24px] font-semibold text-[var(--nm-emerald)]">{p.commissionValue}</p>
          <div className="mt-4 border-t border-[var(--nm-line)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
              <span className="text-[var(--nm-text)]">{p.target}</span>
              <span className="font-semibold text-[var(--nm-emerald)]">{p.targetShare}</span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--nm-emerald-soft)]">
              <div className="h-full w-full rounded-full bg-[var(--nm-emerald)]" />
            </div>
          </div>
        </Card>
      );
  }
}

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-[var(--nm-line)] bg-white p-5 shadow-[0_12px_32px_-18px_rgb(3_17_12/0.18)] transition-shadow duration-500 group-hover:shadow-[0_22px_44px_-20px_rgb(3_17_12/0.28)]", className)}>
      {children}
    </div>
  );
}

const CHIP = {
  emerald: "bg-[var(--nm-emerald-soft)] text-[#066b4a]",
  blue: "bg-[#e8effc] text-[#1d4fb8]",
  amber: "bg-[#fcf1de] text-[#8a5300]",
};

function Chip({ tone, children }: { tone: keyof typeof CHIP; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold", CHIP[tone])}>{children}</span>;
}
