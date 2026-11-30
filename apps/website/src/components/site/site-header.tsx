import { IconArrowRight, IconLanguage, IconMenu2 } from "@tabler/icons-react";
import { Logo } from "@/components/brand/logo";
import { LanguageLink } from "@/components/site/language-link";
import type { Locale } from "@/i18n/config";
import type { HomeCopy } from "@/features/home/copy";
import type { SectionsCopy } from "@/features/home/sections-copy";

/**
 * Floating capsule navigation. At the top of the page it sits transparent over the hero;
 * as the page scrolls, a white pill with a soft shadow fades in behind it (the CSS scroll
 * timeline drives that, so no JavaScript and no work per frame). The links sit in a small
 * segmented group; the main action is a navy pill with an emerald arrow. Phones get a
 * menu button that opens a panel (a <details>, so it works without JavaScript).
 */
export function SiteHeader({
  copy,
  extra,
  locale,
  signInHref,
}: {
  copy: HomeCopy["nav"];
  extra: SectionsCopy["nav"];
  locale: Locale;
  signInHref: string;
}) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const otherLabel = other === "ar" ? "عربي" : "English";
  const otherAria = other === "ar" ? "اقرأ الصفحة بالعربي" : "Read this page in English";
  const links = [
    { href: "#how", label: copy.how },
    { href: "#features", label: copy.features },
    { href: "#screens", label: extra.screens },
    { href: "#faq", label: extra.faq },
  ];

  return (
    <header className="sticky top-3 z-50 mt-3 px-3 sm:top-4 sm:mt-4">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-0 focus:z-[60] focus:rounded-full focus:bg-[var(--nm-ink)] focus:px-4 focus:py-2 focus:text-[14px] focus:text-white"
      >
        {copy.skip}
      </a>
      <div className="relative mx-auto max-w-[1100px]">
        {/* The white pill behind the bar: fades in as the page scrolls (app/site.css). */}
        <div
          aria-hidden="true"
          className="nm-nav-shell absolute inset-0 rounded-full border border-[var(--nm-line)] bg-white shadow-[0_1px_2px_rgb(15_23_42/0.04),0_14px_34px_-14px_rgb(15_23_42/0.22)]"
        />
        <nav className="relative flex h-14 items-center gap-3 ps-4 pe-2 sm:ps-5">
          <a href={`/${locale}`} aria-label="Nomow" className="shrink-0">
            <Logo className="text-[16px] sm:text-[18px]" />
          </a>

          <div className="mx-auto hidden items-center gap-0.5 rounded-full border border-[var(--nm-line)] bg-[var(--nm-paper)] p-1 md:flex">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="rounded-full px-4 py-1.5 text-[14px] text-[var(--nm-text)] transition-[background-color,color,box-shadow] duration-200 hover:bg-white hover:text-[var(--nm-ink)] hover:shadow-[0_1px_3px_rgb(15_23_42/0.1)]"
              >
                {link.label}
              </a>
            ))}
            <LanguageLink
              to={other}
              label={otherAria}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] text-[var(--nm-text)] transition-[background-color,color,box-shadow] duration-200 hover:bg-white hover:text-[var(--nm-ink)] hover:shadow-[0_1px_3px_rgb(15_23_42/0.1)]"
            >
              <IconLanguage className="size-4" stroke={1.7} />
              {otherLabel}
            </LanguageLink>
          </div>

          <div className="ms-auto flex items-center gap-1.5 md:ms-0">
            {signInHref && (
              <a
                href={signInHref}
                className="hidden h-10 items-center rounded-full px-4 font-display text-[14px] font-semibold text-[var(--nm-ink)] transition-colors hover:bg-[var(--nm-paper)] sm:inline-flex"
              >
                {copy.signIn}
              </a>
            )}
            <a
              href="#demo"
              className="group inline-flex h-10 items-center gap-2.5 rounded-full bg-[var(--nm-ink)] ps-4 pe-1.5 font-display text-[14px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[var(--nm-ink-2)] max-sm:pe-4 max-sm:text-[13px]"
            >
              {copy.demo}
              <span className="grid size-7 place-items-center rounded-full bg-[var(--nm-emerald)] max-sm:hidden transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5">
                <IconArrowRight className="flip-rtl size-3.5" stroke={2.2} />
              </span>
            </a>

            {/* Phones: a menu panel. */}
            <details className="group/menu relative md:hidden">
              <summary
                aria-label={copy.menu}
                className="grid size-10 cursor-pointer list-none place-items-center rounded-full border border-[var(--nm-line)] bg-white [&::-webkit-details-marker]:hidden"
              >
                <IconMenu2 className="size-4.5" stroke={1.8} />
              </summary>
              <div className="absolute end-0 top-[calc(100%+10px)] w-[min(300px,calc(100vw-24px))] rounded-3xl border border-[var(--nm-line)] bg-white p-2 shadow-[0_20px_50px_-16px_rgb(15_23_42/0.35)]">
                {links.map((link) => (
                  <a key={link.label} href={link.href} className="block rounded-2xl px-4 py-3 text-[15px] font-medium hover:bg-[var(--nm-paper)]">
                    {link.label}
                  </a>
                ))}
                <LanguageLink to={other} label={otherAria} className="flex items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-medium hover:bg-[var(--nm-paper)]">
                  <IconLanguage className="size-4.5" stroke={1.7} />
                  {otherLabel}
                </LanguageLink>
                {signInHref && (
                  <a href={signInHref} className="mt-1 block rounded-2xl border border-[var(--nm-line)] px-4 py-3 text-center font-display text-[15px] font-semibold">
                    {copy.signIn}
                  </a>
                )}
              </div>
            </details>
          </div>
        </nav>
      </div>
    </header>
  );
}
