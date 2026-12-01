import type { ReactNode } from "react";
import { IconAlertCircle } from "@tabler/icons-react";
import { cn } from "../lib/utils";
import { Label } from "./label";

/*
 * Form fields with inline errors. Forms keep submit enabled, validate on
 * submit, and show what is wrong under the field instead of disabling the
 * button. Add `noValidate` to the <form> so the browser's own bubbles don't
 * appear on top.
 *
 *   <FormField id="email" label="Email" error={errors.email}>
 *     {(control) => <Input {...control} type="email" value={email} … />}
 *   </FormField>
 */

/** Spread onto the field's control so its label, hint and error are announced. */
export interface FieldControlProps {
  id: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
}

export function FormField({
  id,
  label,
  labelAside,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: ReactNode;
  /** Shown at the end of the label row, e.g. a "Forgot password?" link. */
  labelAside?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div data-slot="form-field" className={cn("space-y-2", className)}>
      {labelAside ? (
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={id}>{label}</Label>
          {labelAside}
        </div>
      ) : (
        <Label htmlFor={id}>{label}</Label>
      )}
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </div>
  );
}

/** The red line under a field. Use it directly when FormField doesn't fit. */
export function FieldError({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      data-slot="field-error"
      className={cn("flex items-start gap-1.5 text-xs text-destructive", className)}
    >
      <IconAlertCircle aria-hidden className="mt-px size-3.5 shrink-0" stroke={2} />
      <span>{children}</span>
    </p>
  );
}

/** A failed submit, shown in the form (above the fields) rather than in a toast. */
export function FormAlert({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      data-slot="form-alert"
      className={cn(
        "flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-foreground",
        className,
      )}
    >
      <IconAlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" stroke={2} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * A quick shape check for the client. The API does the real validation; this
 * only catches typos before a round trip.
 */
export function isEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** Focuses the first field id that has an error, in the order given. */
export function focusFirstError(
  errors: Record<string, string | undefined>,
  fieldIds: Record<string, string>,
): void {
  for (const [key, id] of Object.entries(fieldIds)) {
    if (errors[key]) {
      document.getElementById(id)?.focus();
      return;
    }
  }
}
