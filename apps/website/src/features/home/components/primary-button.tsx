import { IconArrowRight } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

/**
 * The main call to action. A glossy emerald pill (top highlight, soft glow) with:
 * - a light that sweeps across it every few seconds while it's on screen (inside a <Live>),
 * - on hover, the label rolls up to a fresh copy and the arrow slides out as a new one slides in,
 * - a small press when clicked.
 * Only transform and opacity change (app/site.css, "Primary button").
 */
export function PrimaryButton({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <a href={href} className={cn("nm-cta group", className)}>
      <span aria-hidden="true" className="nm-anim nm-cta-shine" />
      <span className="nm-cta-label">
        <span className="nm-cta-text">{label}</span>
        <span aria-hidden="true" className="nm-cta-text">
          {label}
        </span>
      </span>
      <span aria-hidden="true" className="nm-cta-arrow">
        <IconArrowRight className="nm-cta-arrow-a flip-rtl" stroke={2.3} />
        <IconArrowRight className="nm-cta-arrow-b flip-rtl" stroke={2.3} />
      </span>
    </a>
  );
}
