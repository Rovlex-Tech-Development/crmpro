import type { CSSProperties, ReactNode } from "react";
import { IconBell, IconBrandFacebook, IconCalendarClock, IconCheck, IconFlame, IconLanguage, IconUserCheck } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import type { RedesignCopy } from "../copy";
import { Live } from "./live";

/**
 * One bento row (reference: cal.com's feature cards): each card is a small, real piece of
 * the product that plays on its own loop while on screen, then a title and one sentence.
 * Colours: white cards, one navy card, one warm gold card. On pointer devices each card
 * lifts on hover and its visual reacts (redesign.css, "Bento hover").
 */
export function PreviewBento({ copy }: { copy: RedesignCopy["bento"] }) {
  return (
    <section id="how" className="relative scroll-mt-20 overflow-clip pt-8 pb-28">
      {/* Decoration: a dot field and two soft washes behind the heading (static). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_160px)]">
        <div className="nm-dots absolute inset-x-0 top-0 h-[640px]" />
        <div className="nm-wash-emerald absolute -top-40 start-[-10%] size-[620px]" />
        <div className="nm-wash-gold absolute top-[30%] end-[-12%] size-[560px]" />
      </div>

      <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-[760px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nm-line)] bg-white px-3 py-1 font-display text-[12.5px] font-semibold text-[var(--nm-emerald)]">
            <span className="size-1.5 rounded-full bg-[var(--nm-emerald)]" />
            {copy.label}
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.1rem)] leading-[1.08] font-bold tracking-[-0.035em] text-balance [html[lang=ar]_&]:leading-[1.35] [html[lang=ar]_&]:tracking-normal">
            {copy.title}
          </h2>
          <p className="mt-4 max-w-[34em] text-[17px] leading-relaxed text-pretty text-[var(--nm-text)]">{copy.lede}</p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-6">
          <Card className="md:col-span-4" title={copy.flow.title} text={copy.flow.text}>
            <Flow steps={copy.flow.steps} />
          </Card>
          <Card className="md:col-span-2" title={copy.nudge.title} text={copy.nudge.text}>
            <Nudges copy={copy.nudge} />
          </Card>
          <Card tone="navy" className="md:col-span-3" title={copy.target.title} text={copy.target.text}>
            <Targets copy={copy.target} />
          </Card>
          <Card tone="gold" className="md:col-span-3" title={copy.arabic.title} text={copy.arabic.text}>
            <OtherLanguage copy={copy.arabic} />
          </Card>
        </div>
      </div>
    </section>
  );
}

function Card({
  title,
  text,
  tone = "light",
  className,
  children,
}: {
  title: string;
  text: string;
  tone?: "light" | "navy" | "gold";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Live
      className={cn(
        "nm-card flex flex-col overflow-hidden rounded-[24px] border p-2",
        tone === "light" && "nm-card-light border-[var(--nm-line)] bg-white",
        tone === "navy" && "border-transparent bg-[var(--nm-ink)] text-white",
        tone === "gold" && "border-[#f6d9b4] bg-[var(--nm-gold-soft)]",
        className,
      )}
    >
      <div
        className={cn(
          "relative flex min-h-[230px] flex-1 items-center justify-center overflow-hidden rounded-[18px] p-5 sm:p-7",
          tone === "light" && "bg-[var(--nm-paper)]",
          tone === "navy" && "bg-[var(--nm-ink-2)]",
          tone === "gold" && "bg-[#fff6ec]",
        )}
      >
        {/* A faint grid inside each visual, like a plan. */}
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0", tone === "navy" ? "nm-plan-light" : "nm-plan")}
        />
        <div className="relative flex w-full justify-center">{children}</div>
      </div>
      <div className="px-4 pt-5 pb-4 sm:px-5">
        <h3 className="font-display text-[18px] font-semibold tracking-[-0.01em] [html[lang=ar]_&]:tracking-normal">{title}</h3>
        <p className={cn("mt-1.5 text-[15px] leading-relaxed text-pretty", tone === "navy" ? "text-[#9ca5b9]" : "text-[var(--nm-text)]")}>{text}</p>
      </div>
    </Live>
  );
}

/** A lead from an ad, its owner, its next step, joined by lines that draw in turn. */
function Flow({ steps }: { steps: RedesignCopy["bento"]["flow"]["steps"] }) {
  const icons = [IconBrandFacebook, IconUserCheck, IconCalendarClock];
  const tones = [
    "bg-[var(--nm-gold-soft)] text-[var(--nm-gold-ink)]",
    "bg-[var(--nm-emerald-soft)] text-[var(--nm-emerald)]",
    "bg-[var(--nm-ink)] text-white",
  ];
  return (
    <div className="flex w-full max-w-[640px] flex-col items-stretch md:flex-row md:items-center">
      {steps.map((step, index) => {
        const Icon = icons[index];
        return (
          <div key={step.kicker} className="contents">
            {index > 0 && (
              <span aria-hidden="true" className="relative mx-auto h-5 w-px md:mx-0 md:h-px md:w-auto md:min-w-6 md:flex-1">
                <span className={cn("nm-anim absolute inset-0 bg-[var(--nm-emerald)]", index === 1 ? "nm-line-1" : "nm-line-2")} />
                {/* On hover the joins turn gold. */}
                <span className="nm-flow-join absolute inset-0 bg-[var(--nm-gold)]" />
              </span>
            )}
            {/* Outer wrapper moves on hover; the inner card plays the loop (both on transform). */}
            <div className="nm-flow-step md:w-[180px]" style={{ "--hover-in": `${index * 70}ms` } as CSSProperties}>
              <div
                className={cn(
                  "nm-anim flex items-center gap-3 rounded-2xl border border-[var(--nm-line)] bg-white p-3 shadow-[0_10px_30px_-14px_rgb(15_23_42/0.3)] md:flex-col md:items-start md:gap-2.5",
                  `nm-step-${index + 1}`,
                )}
              >
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tones[index])}>
                  <Icon className="size-4.5" stroke={1.9} />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-[11.5px] text-[var(--nm-subtle)]">{step.kicker}</span>
                  <span className="mt-0.5 block font-display text-[14px] font-semibold">{step.main}</span>
                  <span className="mt-0.5 block text-[12px] text-[var(--nm-text)]">{step.meta}</span>
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Three agents with overdue work; a nudge goes to each in turn, then a toast confirms. */
function Nudges({ copy }: { copy: RedesignCopy["bento"]["nudge"] }) {
  return (
    <div className="relative w-full max-w-[300px]">
      <div className="divide-y divide-[var(--nm-line)] overflow-hidden rounded-2xl border border-[var(--nm-line)] bg-white">
        {copy.agents.map((agent, index) => (
          <div key={agent.name} className="nm-row flex items-center gap-3 px-3.5 py-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--nm-paper)] font-display text-[11px] font-semibold text-[var(--nm-text)]">
              {agent.name.split(" ").map((part) => part[0]).join("")}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-display text-[13.5px] font-semibold">{agent.name}</span>
              <span className="block text-[12px] text-[var(--nm-rose)]">{agent.meta}</span>
            </span>
            <span className="grid text-[12px] font-semibold">
              <span className={cn("nm-anim inline-flex items-center gap-1 rounded-lg border border-[var(--nm-border)] px-2.5 py-1 [grid-area:1/1]", `nm-nudge-${index + 1}-off`)}>
                <IconBell className="size-3.5" stroke={1.8} />
                {copy.action}
              </span>
              <span className={cn("nm-anim inline-flex items-center gap-1 rounded-lg bg-[var(--nm-emerald)] px-2.5 py-1 text-white [grid-area:1/1]", `nm-nudge-${index + 1}-on`)}>
                <IconCheck className="size-3.5" stroke={2.4} />
                {copy.done}
              </span>
              {/* Hovering a row offers the nudge, as the real button does. */}
              <span className="nm-row-cta inline-flex items-center gap-1 rounded-lg bg-[var(--nm-ink)] px-2.5 py-1 text-white [grid-area:1/1]">
                <IconBell className="size-3.5" stroke={1.8} />
                {copy.action}
              </span>
            </span>
          </div>
        ))}
      </div>
      <div className="nm-anim nm-nudge-toast absolute inset-x-3 -bottom-4 flex items-center gap-2 rounded-xl bg-[var(--nm-ink)] px-3 py-2 text-[12px] text-white shadow-[0_12px_30px_-10px_rgb(15_23_42/0.5)]">
        <IconBell className="size-3.5 shrink-0 text-[var(--nm-mint)]" stroke={2} />
        <span className="truncate">{copy.toast}</span>
      </div>
    </div>
  );
}

/** This month's money against target: bars fill once as the card comes into view. */
function Targets({ copy }: { copy: RedesignCopy["bento"]["target"] }) {
  return (
    <div className="w-full max-w-[420px] space-y-3">
      {copy.rows.map((row, index) => (
        <div key={row.label} className="nm-target relative rounded-xl px-3 py-2">
          {/* Hover: the row lights up and shows how far along it is. */}
          <span aria-hidden="true" className="nm-target-glow absolute inset-0 rounded-xl bg-white/[0.06]" />
          <div className="relative flex items-baseline justify-between gap-3">
            <span className="text-[13px] text-[#9ca5b9]">{row.label}</span>
            <span className="font-display text-[15px] font-semibold tabular-nums">{row.value}</span>
          </div>
          <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={cn("nm-anim nm-bar h-full rounded-full", row.behind ? "bg-[var(--nm-gold)]" : "bg-[var(--nm-mint)]")}
              style={{ "--fill": row.fill, "--in": `${index * 140}ms` } as CSSProperties}
            />
          </div>
          <div className="relative mt-1.5 flex items-center justify-between text-[11.5px]">
            <span className={row.behind ? "text-[var(--nm-gold)]" : "text-[var(--nm-mint)]"}>{row.behind ? copy.behind : copy.onTrack}</span>
            <span className="nm-target-share text-[#9ca5b9] tabular-nums">
              {Math.round(row.fill * 100)}% {copy.ofTarget}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** The same follow-up card in both languages: hover flips it to the page's own language. */
function OtherLanguage({ copy }: { copy: RedesignCopy["bento"]["arabic"] }) {
  const isArabic = (text: string) => /[؀-ۿ]/.test(text);
  const sample = (title: string, meta: string, className: string) => (
    <div
      dir={isArabic(title) ? "rtl" : "ltr"}
      lang={isArabic(title) ? "ar" : "en"}
      className={cn(
        "nm-lang rounded-2xl border border-[#f6d9b4] bg-white p-4 text-start shadow-[0_14px_34px_-16px_rgb(143_90_6/0.35)] [grid-area:1/1]",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--nm-emerald-soft)] text-[var(--nm-emerald)]">
          <IconLanguage className="size-5" stroke={1.8} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-[15px] font-semibold">{title}</span>
          <span className="mt-1 inline-flex items-center gap-1 text-[12.5px] text-[var(--nm-text)]">
            <IconFlame className="size-3.5 text-[var(--nm-rose)]" stroke={1.9} />
            {meta}
          </span>
        </span>
      </div>
    </div>
  );
  return (
    <div className="w-full max-w-[340px]">
      <div className="grid">
        {sample(copy.sample, copy.sampleMeta, "nm-lang-a")}
        {sample(copy.sampleOwn, copy.sampleOwnMeta, "nm-lang-b")}
      </div>
      <span className="mt-4 hidden text-center text-[12px] text-[var(--nm-gold-ink)] [@media(hover:hover)]:block">{copy.hoverHint}</span>
    </div>
  );
}
