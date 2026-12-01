import { Aref_Ruqaa } from "next/font/google";
import type { CSSProperties } from "react";
import type { LandingCopy } from "@/features/home/landing-copy";
import { cn } from "@/lib/utils";
import { Container, SectionHead } from "./parts";

/** Handwriting for the notebook only (decoration below the fold, so it isn't preloaded). */
const hand = Aref_Ruqaa({ weight: ["400", "700"], subsets: ["arabic", "latin"], display: "swap", preload: false });

type Copy = LandingCopy["challenge"];

/**
 * The challenge (docs/website/README.md, Page): how clients get forgotten, shown as the three
 * places it really happens (a team chat, a shared spreadsheet, a notebook), each on a plain plate
 * with its caption, then one sentence on what Nomow changes. Phones see the spreadsheet only.
 */
export function Challenge({ copy }: { copy: Copy }) {
  const plates = [
    { key: "chat", body: <ChatGroup copy={copy.chat} />, ...copy.items[0], phone: false },
    { key: "sheet", body: <Sheet copy={copy.sheet} />, ...copy.items[1], phone: true },
    { key: "notebook", body: <Notebook lines={copy.notebook} />, ...copy.items[2], phone: false },
  ];
  return (
    <section aria-labelledby="challenge-title" className="border-y border-[var(--nm-line)] bg-[var(--nm-paper)] py-24 lg:py-36">
      <Container>
        <SectionHead id="challenge-title" num="01" label={copy.label} line1={copy.titleLine1} line2={copy.titleLine2} text={copy.text} />

        <ul className="nm-reveal mt-14 grid gap-6 sm:grid-cols-3 lg:mt-20 lg:gap-6">
          {plates.map((plate) => (
            <li key={plate.key} className={cn(!plate.phone && "max-sm:hidden")}>
              <div className="nm-plate nm-lift group relative grid aspect-[400/500] place-items-center overflow-hidden rounded-[20px] border border-[var(--nm-line)] bg-white p-[7%]" aria-hidden="true">
                {plate.body}
              </div>
              <div className="nm-rule mt-8 border-t border-[var(--nm-line)] pt-5 max-sm:hidden">
                <h3 className="font-display text-[19px] font-semibold">{plate.title}</h3>
                <p className="mt-2 text-[16px] leading-[1.75] text-[var(--nm-text)]">{plate.text}</p>
              </div>
            </li>
          ))}
        </ul>
        {/* Phones: the three places as a list under the one plate. */}
        <ul className="mt-6 sm:hidden">
          {copy.items.map((item) => (
            <li key={item.title} className="border-t border-[var(--nm-line)] py-4 last:border-b">
              <h3 className="font-display text-[17px] font-semibold">{item.title}</h3>
              <p className="mt-1 text-[15px] leading-[1.7] text-[var(--nm-text)]">{item.text}</p>
            </li>
          ))}
        </ul>

        <figure className="nm-reveal mx-auto mt-20 max-w-[960px] border-t border-[var(--nm-line)] pt-12 text-center lg:mt-28 lg:pt-16">
          <span aria-hidden="true" className="block font-display text-[5rem] leading-none text-[var(--nm-emerald)] lg:text-[7rem]">
            ”
          </span>
          <blockquote className="mt-2 font-display text-[clamp(1.5rem,3vw,2.5rem)] leading-[1.6] font-medium text-balance">{copy.quote}</blockquote>
        </figure>
      </Container>
    </section>
  );
}

/** A team group chat where a client gets lost. */
function ChatGroup({ copy }: { copy: Copy["chat"] }) {
  const tint: Record<string, string> = { 0: "text-[#00845b]", 1: "text-[#b45309]", 2: "text-[#7c3aed]" };
  const people = [...new Set(copy.messages.filter((m) => m.who).map((m) => m.who))];
  return (
    <div className="w-full overflow-hidden rounded-[22px] bg-[#efeae2] text-start shadow-[0_10px_30px_-8px_rgb(3_17_12/0.12)]">
      <div className="flex items-center gap-3 bg-white px-4 py-3">
        <span className="size-8 shrink-0 rounded-full bg-[var(--nm-emerald-soft)]" />
        <span className="min-w-0 leading-tight">
          <span className="block text-[13px] font-semibold text-[var(--nm-ink)]">{copy.group}</span>
          <span className="block truncate text-[10.5px] text-[var(--nm-subtle)]">{copy.members}</span>
        </span>
      </div>
      <div className="flex flex-col gap-1.5 p-3">
        {copy.messages.map((m, i) => (
          <div
            key={i}
            style={{ "--i": i } as CSSProperties}
            className={cn(
              "nm-pop max-w-[82%] rounded-xl px-2.5 pt-1.5 pb-1 shadow-[0_1px_1px_rgb(0_0_0/0.06)]",
              m.out ? "self-end bg-[#d9fdd3]" : "self-start bg-white",
            )}
          >
            {m.who && <span className={cn("block text-[10px] font-semibold", tint[people.indexOf(m.who)])}>{m.who}</span>}
            <span className="block text-[12px] leading-snug text-[var(--nm-ink)]">{m.text}</span>
            <span className="nm-num block text-end text-[9px] text-[var(--nm-subtle)]">{m.time}</span>
          </div>
        ))}
        <span style={{ "--i": copy.messages.length } as CSSProperties} className="nm-pop mt-1 self-center rounded-md bg-white/85 px-2.5 py-1 text-[10px] text-[var(--nm-text)]">{copy.last}</span>
      </div>
    </div>
  );
}

/** The "final" spreadsheet: duplicates, late follow-ups and blanks. */
function Sheet({ copy }: { copy: Copy["sheet"] }) {
  return (
    <div className="w-full overflow-hidden rounded-[16px] bg-white text-start ring-1 ring-black/5 shadow-[0_10px_30px_-8px_rgb(3_17_12/0.12)]">
      <div className="flex items-center gap-1.5 bg-[#f3f4f6] px-3 py-2.5">
        <span className="size-2 rounded-full bg-[#e0312e]/75" />
        <span className="size-2 rounded-full bg-[#cf8925]/75" />
        <span className="size-2 rounded-full bg-[#169c6e]/75" />
        <span dir="ltr" className="ms-auto truncate text-[10.5px] font-medium text-[var(--nm-text)]">
          {copy.file}
        </span>
      </div>
      <table className="w-full table-fixed border-collapse text-[10.5px]">
        <thead>
          <tr className="bg-[var(--nm-paper)] text-[var(--nm-text)]">
            {copy.columns.map((column, i) => (
              <th key={column} className={cn("border border-[var(--nm-line)] px-1.5 py-2 text-start font-semibold", i === 0 && "w-[30%]")}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {copy.rows.map((row, r) => (
            <tr key={r} style={{ "--i": r } as CSSProperties} className={cn("nm-pop", r === 2 && "bg-[#fef3c7]")}>
              {row.map((value, c) => {
                const late = /\d/.test(value) && c === 2;
                const empty = value === "?" || value === "؟" || value === "—";
                return (
                  <td
                    key={c}
                    className={cn(
                      "relative h-9 truncate border border-[var(--nm-line)] px-1.5",
                      late && "bg-[#fdecec] text-[#b4312b]",
                      empty && "text-[var(--nm-subtle)]",
                      c === 1 && "nm-num",
                      r === 4 && c === 2 && "outline-2 -outline-offset-2 outline-[#169c6e]",
                    )}
                  >
                    {r === 2 && c === 2 ? (
                      <span className="rounded bg-[#cf8925] px-1.5 py-0.5 text-[9.5px] font-medium text-white">{copy.duplicate}</span>
                    ) : (
                      value
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A notebook page in someone's handwriting, with a coffee ring. */
function Notebook({ lines }: { lines: string[] }) {
  return (
    <div className={cn(hand.className, "nm-paper-lines relative w-full -rotate-[1.5deg] overflow-hidden transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:rotate-0 rounded-[14px] px-6 pt-10 pb-8 text-start shadow-[0_10px_30px_-8px_rgb(3_17_12/0.14)]")}>
      <div className="absolute inset-x-5 top-3 flex justify-between">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="size-2.5 rounded-full bg-[#e7dcc4]" />
        ))}
      </div>
      <ul className="space-y-[10px] ps-8 text-[clamp(15px,1.5vw,20px)] leading-[30px] text-[#1e3a8a]">
        {lines.map((line, i) => (
          <li
            key={line}
            style={{ "--i": i } as CSSProperties}
            className={cn(
              "nm-pop relative",
              i === 0 && "line-through decoration-[#1e3a8a]/80",
              i === 3 && "mt-[40px] font-bold text-[#b4312b] before:absolute before:-inset-x-3 before:-inset-y-2 before:rotate-[3deg] before:rounded-[50%] before:border-2 before:border-[#b4312b]/70",
            )}
          >
            {line}
          </li>
        ))}
      </ul>
      <span className="absolute -bottom-6 end-6 size-28 rounded-full border-[7px] border-[#8b5e34]/15" />
    </div>
  );
}
