"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@crmpro/ui/button";
import { FormAlert, FormField, isEmailAddress } from "@crmpro/ui/field";
import { Input } from "@crmpro/ui/input";
import { FindWorkspace } from "@/features/auth/components/find-workspace";
import { useHostWorkspace } from "@/features/auth/hooks/use-host-workspace";
import { requestPasswordReset } from "@/features/auth/recovery-api";
import { ApiError } from "@/lib/api/client";
import { AuthCard } from "./auth-card";

export function ForgotPasswordPage() {
  const searchParams = useSearchParams();
  const { status, workspace } = useHostWorkspace();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [emailError, setEmailError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    const nextEmailError = !email.trim()
      ? "Enter your email address."
      : !isEmailAddress(email)
        ? "Enter a valid email address."
        : undefined;
    setEmailError(nextEmailError);
    if (nextEmailError) {
      document.getElementById("email")?.focus();
      return;
    }
    if (!workspace) {
      setFormError(
        status === "loading"
          ? "Still loading your workspace. Try again in a moment."
          : "We couldn't find this workspace. Check the address you opened.",
      );
      return;
    }

    setSubmitting(true);
    try {
      await requestPasswordReset({ tenantSlug: workspace.slug, email: email.trim() });
      setSent(true);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthCard
        title="Check your email"
        description={
          <>
            If <span className="font-medium text-foreground">{email}</span> has an account in{" "}
            <span className="font-medium text-foreground">{workspace?.name}</span>, a link to set a new
            password is on its way. It works once, for 30 minutes.
          </>
        }
      >
        <span />
      </AuthCard>
    );
  }

  // Passwords belong to a workspace: on the bare domain, find it first.
  if (status === "apex") {
    return (
      <AuthCard title="" showBackLink={false}>
        <FindWorkspace />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      description={
        workspace
          ? `Enter the email you use in ${workspace.name} and we'll send you a link to choose a new password.`
          : "Enter your email and we'll send you a link to choose a new password."
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <FormField id="email" label="Email" error={emailError}>
          {(control) => (
            <Input
              {...control}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError(undefined);
              }}
              placeholder="you@company.com"
            />
          )}
        </FormField>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Sending…" : "Send reset link"}
        </Button>
      </form>
    </AuthCard>
  );
}
