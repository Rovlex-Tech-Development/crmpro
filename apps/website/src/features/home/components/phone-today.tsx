import {
  IconAlarm,
  IconBell,
  IconBolt,
  IconBrandWhatsapp,
  IconBriefcase,
  IconCalendarCheck,
  IconCheck,
  IconFileText,
  IconFlame,
  IconMenu2,
  IconPhone,
  IconSparkles,
  IconTarget,
  IconUsers,
} from "@tabler/icons-react";
import type { HomeCopy } from "@/features/home/copy";

const TAB_ICONS = [IconCalendarCheck, IconUsers, IconBriefcase, IconTarget];

/**
 * The agent's Today page on a phone (hero, small screens), coded to match the app: greeting
 * and progress, the next follow-up with its actions, and the overdue list. Coded rather than a
 * screenshot so it stays sharp at phone size and reads in Arabic on the Arabic page. A new lead
 * drops in as a notification, then gets an owner (the same loop as the desktop toasts).
 */
export function PhoneToday({ copy, notify }: { copy: HomeCopy["phone"]; notify: HomeCopy["hero"] }) {
  return (
    <div className="relative mx-auto w-[min(300px,82vw)]">
      {/* Frame: a navy bezel around a white screen. */}
      <div className="rounded-[46px] bg-[#0b1120] p-[9px] shadow-[0_40px_80px_-24px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(255_255_255/0.08)]">
        {/* A real phone's proportions (about 19.5:9), not just as tall as its content. */}
        <div className="relative flex aspect-[9/19.5] flex-col overflow-hidden rounded-[38px] bg-[var(--nm-paper)] text-[var(--nm-ink)]">
          {/* Status bar and the island. */}
          <div dir="ltr" className="relative flex h-11 items-center justify-between px-6 text-[12px] font-semibold">
            <span>{copy.time}</span>
            <span className="absolute start-1/2 top-2.5 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#0b1120]" />
            <span className="flex items-center gap-1">
              <span className="flex h-2.5 items-end gap-[2px]">
                <span className="h-1 w-[3px] rounded-sm bg-current" />
                <span className="h-1.5 w-[3px] rounded-sm bg-current" />
                <span className="h-2 w-[3px] rounded-sm bg-current" />
                <span className="h-2.5 w-[3px] rounded-sm bg-current" />
              </span>
              <span className="ms-1 h-2.5 w-5 rounded-[3px] border border-current p-[1px]">
                <span className="block h-full w-3/4 rounded-[1px] bg-current" />
              </span>
            </span>
          </div>

          {/* App bar. */}
          <div className="flex items-center gap-2.5 border-b border-[var(--nm-line)] bg-white px-3.5 py-2.5">
            <IconMenu2 className="size-4.5 text-[var(--nm-text)]" stroke={1.8} />
            <span className="font-display text-[14px] font-semibold">{copy.page}</span>
            <span className="relative ms-auto">
              <IconBell className="size-4.5 text-[var(--nm-text)]" stroke={1.8} />
              <span className="absolute -end-1.5 -top-1.5 grid size-3.5 place-items-center rounded-full bg-[var(--nm-emerald)] text-[7.5px] font-bold text-white">19</span>
            </span>
            <span className="grid size-7 place-items-center rounded-full bg-[var(--nm-emerald-soft)] font-display text-[10px] font-semibold text-[var(--nm-emerald)]">NE</span>
          </div>

          <div className="min-h-0 flex-1 space-y-2.5 overflow-hidden p-3">
            {/* Greeting and progress. */}
            <div className="flex items-center gap-3 rounded-2xl border border-[var(--nm-line)] bg-white p-3">
              <span className="relative grid size-12 shrink-0 place-items-center">
                <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden="true">
                  <circle cx="24" cy="24" r="20" fill="none" stroke="#ebedef" strokeWidth="4" />
                  <circle cx="24" cy="24" r="20" fill="none" stroke="#00845b" strokeWidth="4" strokeLinecap="round" strokeDasharray="125.6" strokeDashoffset="110" />
                </svg>
                <span className="text-center leading-none">
                  <span dir="ltr" className="block font-display text-[11px] font-semibold">3/24</span>
                  <span className="block text-[7.5px] text-[var(--nm-subtle)]">{copy.done}</span>
                </span>
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-[14px] font-semibold">{copy.greeting}</span>
                <span className="block text-[11px] text-[var(--nm-subtle)]">{copy.date}</span>
                <span className="mt-1.5 flex gap-1.5 text-[9.5px] text-[var(--nm-text)]">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nm-line)] px-1.5 py-0.5">
                    <IconPhone className="size-2.5" stroke={2} /> 4 {copy.calls}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--nm-line)] px-1.5 py-0.5">
                    <IconBrandWhatsapp className="size-2.5" stroke={2} /> 2 {copy.whatsapp}
                  </span>
                </span>
              </span>
            </div>

            {/* Up next. */}
            <div className="overflow-hidden rounded-2xl border border-[#9fe1cb] bg-white">
              <div className="flex items-center justify-between bg-[#f0fbf6] px-3 py-1.5 text-[10.5px] font-semibold">
                <span className="inline-flex items-center gap-1 text-[var(--nm-emerald)]">
                  <IconSparkles className="size-3" stroke={2} /> {copy.upNext}
                </span>
                <span className="text-[#c62828]">{copy.overdueBy}</span>
              </div>
              <div className="flex gap-2.5 px-3 pt-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#e8f7f0] text-[var(--nm-emerald)]">
                  <IconPhone className="size-4" stroke={1.9} />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block font-display text-[13px] font-semibold">{copy.task}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1 text-[10.5px]">
                    <span className="font-semibold">{copy.lead}</span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#fdecec] px-1.5 py-px text-[9px] font-semibold text-[#c62828]">
                      <IconFlame className="size-2.5" stroke={2} />
                      {copy.hot}
                    </span>
                    <span className="rounded-full bg-[#f1edfd] px-1.5 py-px text-[9px] text-[#5b45b0]">{copy.stage}</span>
                  </span>
                  <span className="mt-1 block text-[10px] text-[var(--nm-subtle)]">{copy.last}</span>
                </span>
              </div>
              <div className="mt-2.5 flex gap-1.5 border-t border-[var(--nm-line)] p-2 text-[10.5px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--nm-emerald)] px-2.5 py-1.5 text-white">
                  <IconPhone className="size-3" stroke={2.2} /> {copy.call}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--nm-line)] px-2 py-1.5">
                  <IconBrandWhatsapp className="size-3" stroke={2} />
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--nm-line)] px-2 py-1.5">
                  <IconCheck className="size-3" stroke={2.2} /> {copy.log}
                </span>
              </div>
            </div>

            {/* Overdue. */}
            <div>
              <div className="flex items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold">
                <IconAlarm className="size-3.5 text-[#c62828]" stroke={2} />
                {copy.overdue} <span className="font-normal text-[var(--nm-subtle)]">23</span>
              </div>
              <div className="divide-y divide-[var(--nm-line)] overflow-hidden rounded-2xl border border-[var(--nm-line)] bg-white">
                {copy.rows.map((row) => (
                  <div key={row.lead} className="flex items-center gap-2.5 px-3 py-2">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#fff4e5] text-[#b7791f]">
                      <IconFileText className="size-3.5" stroke={1.9} />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[11.5px] font-semibold">{row.task}</span>
                      <span className="block truncate text-[9.5px] text-[var(--nm-subtle)]">
                        {row.lead} · <span className="text-[#c62828]">{row.when}</span>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-md border border-[var(--nm-line)] px-1.5 py-1 text-[9.5px] font-semibold">
                      <IconCheck className="size-2.5" stroke={2.4} />
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* This month's targets. */}
            <div className="rounded-2xl border border-[var(--nm-line)] bg-white p-3">
              <div className="text-[9.5px] font-semibold tracking-wide text-[var(--nm-subtle)] uppercase">{copy.targetsTitle}</div>
              <div className="mt-2 space-y-2.5">
                {copy.targets.map((target) => (
                  <div key={target.label}>
                    <div className="flex items-baseline justify-between text-[11px]">
                      <span className="font-semibold">{target.label}</span>
                      <span dir="ltr" className="text-[var(--nm-subtle)] tabular-nums">{target.value}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#ebedef]">
                      <div className={target.behind ? "h-full rounded-full bg-[#f59e0b]" : "h-full rounded-full bg-[var(--nm-emerald)]"} style={{ width: `${target.fill * 100}%` }} />
                    </div>
                    <div className={target.behind ? "mt-0.5 text-[9.5px] text-[#b45309]" : "mt-0.5 text-[9.5px] text-[var(--nm-emerald)]"}>
                      {target.behind ? copy.behind : copy.onTrack}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom tab bar and the home indicator. */}
          <div className="border-t border-[var(--nm-line)] bg-white px-2 pt-1.5 pb-2">
            <div className="grid grid-cols-4">
              {copy.tabs.map((tab, index) => {
                const Icon = TAB_ICONS[index];
                return (
                  <span key={tab} className={index === 0 ? "flex flex-col items-center gap-0.5 text-[var(--nm-emerald)]" : "flex flex-col items-center gap-0.5 text-[var(--nm-subtle)]"}>
                    <Icon className="size-4.5" stroke={index === 0 ? 2.1 : 1.7} />
                    <span className="text-[9px] font-semibold">{tab}</span>
                  </span>
                );
              })}
            </div>
            <div className="mx-auto mt-2 h-1 w-24 rounded-full bg-[var(--nm-ink)]" />
          </div>

          {/* Notifications drop in at the top of the screen (loops while on screen). */}
          <div className="pointer-events-none absolute inset-x-2.5 top-11 grid gap-1.5 text-start">
            <div className="nm-anim nm-toast-a flex items-center gap-2.5 rounded-[18px] bg-white/95 p-2.5 shadow-[0_12px_30px_-10px_rgb(15_23_42/0.45)] ring-1 ring-black/5">
              <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[var(--nm-gold-soft)] text-[var(--nm-gold-ink)]">
                <IconBolt className="size-4" stroke={2} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="flex items-center justify-between text-[9.5px] text-[var(--nm-subtle)]">
                  <span className="font-semibold tracking-wide">{copy.notifyApp}</span>
                  <span>{copy.notifyNow}</span>
                </span>
                <span className="block font-display text-[12px] font-semibold">{notify.toastNew}</span>
                <span className="block truncate text-[10.5px] text-[var(--nm-text)]">{notify.toastSource}</span>
              </span>
            </div>
            <div className="nm-anim nm-toast-b flex items-center gap-2.5 rounded-[18px] bg-[var(--nm-ink)] p-2.5 text-white shadow-[0_12px_30px_-10px_rgb(15_23_42/0.6)]">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--nm-mint)] font-display text-[10px] font-semibold text-[var(--nm-ink)]">NE</span>
              <span className="min-w-0 leading-tight">
                <span className="block font-display text-[12px] font-semibold">{notify.toastAssigned}</span>
                <span className="block truncate text-[10.5px] text-[#9ca5b9]">{notify.toastNext}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
