"use client";

import { useState } from "react";
import Link from "next/link";
import { AppIcons } from "@/components/icons/app-icons";
import { Button } from "@crmpro/ui/button";
import {
  FormAlert,
  FormField,
  focusFirstError,
  isEmailAddress,
} from "@crmpro/ui/field";
import { Input } from "@crmpro/ui/input";
import { apexUrl } from "@/lib/workspace-host";
import type { WorkspaceLookupResult } from "@/types/auth";

interface CredentialsStepProps {
  workspace: WorkspaceLookupResult;
  email: string;
  password: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
  /** Called when submit is stopped by a field error, to clear a stale sign-in error. */
  onInvalid: () => void;
  isSubmitting: boolean;
  /** The last failed sign-in, shown above the fields. */
  error: string | null;
}

type CredentialErrors = { email?: string; password?: string };

const FIELD_IDS = { email: "email", password: "password" };

function validate(email: string, password: string): CredentialErrors {
  const errors: CredentialErrors = {};
  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!isEmailAddress(email)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

export function CredentialsStep({
  workspace,
  email,
  password,
  onEmailChange,
  onPasswordChange,
  onSubmit,
  onInvalid,
  isSubmitting,
  error,
}: CredentialsStepProps) {
  const [errors, setErrors] = useState<CredentialErrors>({});

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (isSubmitting) return;
        const next = validate(email, password);
        setErrors(next);
        if (next.email || next.password) {
          onInvalid();
          focusFirstError(next, FIELD_IDS);
          return;
        }
        onSubmit();
      }}
    >
      <div className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
            <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary/10 text-primary">
              {workspace.logoUrl ? (
                // Signed storage URL from the workspace lookup.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={workspace.logoUrl}
                  alt=""
                  className="size-full bg-white object-contain"
                />
              ) : (
                <AppIcons.building className="size-4" stroke={1.75} />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{workspace.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {typeof window === "undefined" ? workspace.slug : window.location.host}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">Sign in to your workspace</h1>
            <p className="text-sm text-muted-foreground">
              Enter your account credentials to continue.
            </p>
          </div>
        </div>
      </div>

      {error ? <FormAlert>{error}</FormAlert> : null}

      <div className="space-y-4">
        <FormField id={FIELD_IDS.email} label="Email" error={errors.email}>
          {(control) => (
            <div className="relative">
              <AppIcons.mail
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                stroke={1.75}
              />
              <Input
                {...control}
                type="email"
                value={email}
                onChange={(event) => {
                  onEmailChange(event.target.value);
                  setErrors((current) => ({ ...current, email: undefined }));
                }}
                placeholder="you@company.com"
                autoComplete="email"
                autoFocus
                disabled={isSubmitting}
                className="pl-9"
              />
            </div>
          )}
        </FormField>

        <FormField
          id={FIELD_IDS.password}
          label="Password"
          error={errors.password}
          labelAside={
            <Link
              href={`/forgot-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ""}`}
              className="text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          {(control) => (
            <div className="relative">
              <AppIcons.lock
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                stroke={1.75}
              />
              <Input
                {...control}
                type="password"
                value={password}
                onChange={(event) => {
                  onPasswordChange(event.target.value);
                  setErrors((current) => ({ ...current, password: undefined }));
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={isSubmitting}
                className="pl-9"
              />
            </div>
          )}
        </FormField>
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <AppIcons.loader className="size-4 animate-spin" stroke={2} />
            Signing in...
          </>
        ) : (
          <>
            Sign in
            <AppIcons.arrowRight className="size-4" stroke={2} />
          </>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        Not your workspace?{" "}
        <a href={apexUrl("/login")} className="hover:text-foreground hover:underline">
          Find yours
        </a>
      </p>
    </form>
  );
}
