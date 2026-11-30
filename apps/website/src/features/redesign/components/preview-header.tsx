import { Logo } from "@/components/brand/logo";
import { LanguageLink } from "@/components/site/language-link";
import type { Locale } from "@/i18n/config";
import type { RedesignCopy } from "../copy";

/**
 * Light header: a solid bar (no backdrop blur, which repaints on every scroll frame), the
 * logo, three links, the language switch and the two pill actions.
 */
export function PreviewHeader({
  copy,
  locale,
  signInHref,
}: {
  copy: RedesignCopy["nav"];
  locale: Locale;
  signInHref: string;
}) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--nm-line)] bg-[var(--nm-paper)]">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <a href={`/${locale}/preview`} aria-label="Nomow">
          <Logo className="text-[19px]" />
        </a>
        <nav className="hidden items-center gap-7 text-[14.5px] text-[var(--nm-text)] md:flex">
          <a href="#how" className="transition-colors hover:text-[var(--nm-ink)]">{copy.how}</a>
          <a href="#how" className="transition-colors hover:text-[var(--nm-ink)]">{copy.features}</a>
        </nav>
        <div className="ms-auto flex items-center gap-2.5">
          <LanguageLink
            to={other}
            label={other === "ar" ? "اقرأ الصفحة بالعربي" : "Read this page in English"}
            className="hidden h-9 items-center rounded-full px-3 text-[14px] text-[var(--nm-text)] transition-colors hover:text-[var(--nm-ink)] sm:inline-flex"
          >
            {other === "ar" ? "عربي" : "English"}
          </LanguageLink>
          {signInHref && (
            <a
              href={signInHref}
              className="hidden h-9 items-center rounded-full border border-[var(--nm-border)] bg-white px-4 font-display text-[14px] font-semibold transition-colors hover:border-[var(--nm-ink)] sm:inline-flex"
            >
              {copy.signIn}
            </a>
          )}
          <a
            href="#demo"
            className="inline-flex h-9 items-center rounded-full bg-[var(--nm-ink)] px-4 font-display text-[14px] font-semibold text-white transition-colors hover:bg-[var(--nm-ink-2)]"
          >
            {copy.demo}
          </a>
        </div>
      </div>
    </header>
  );
}
