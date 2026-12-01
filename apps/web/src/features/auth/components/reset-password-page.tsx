"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@crmpro/ui/button";
import { FormAlert, focusFirstError } from "@crmpro/ui/field";
import { resetPassword } from "@/features/auth/recovery-api";
import { ApiError } from "@/lib/api/client";
import { AuthCard } from "./auth-card";
import {
  NEW_PASSWORD_FIELD_IDS,
  NewPasswordFields,
  validateNewPassword,
  type NewPasswordErrors,
} from "./new-password-fields";

export function ResetPasswordPage() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<NewPasswordErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  if (!token) {
    return (
      <AuthCard title="Reset your password" description="This link is incomplete. Request a new one.">
        <Button asChild variant="outline" className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard
        title="Password updated"
        description="You were signed out of every device. Sign in with your new password."
        showBackLink={false}
      >
        <Button asChild className="w-full">
          <Link href="/login">Sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    const next = validateNewPassword(password, confirm);
    setErrors(next);
    if (next.password || next.confirm) {
      focusFirstError(next, NEW_PASSWORD_FIELD_IDS);
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Choose a new password" description="You'll be signed out of every device once it's saved.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <NewPasswordFields
          password={password}
          confirm={confirm}
          errors={errors}
          onPasswordChange={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          onConfirmChange={(value) => {
            setConfirm(value);
            setErrors((current) => ({ ...current, confirm: undefined }));
          }}
          disabled={submitting}
        />
        <Button
          type="submit"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? "Saving…" : "Save new password"}
        </Button>
      </form>
    </AuthCard>
  );
}
