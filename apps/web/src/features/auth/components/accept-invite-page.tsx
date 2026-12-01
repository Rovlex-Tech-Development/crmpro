"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { workspaceLoginHref } from "@/lib/workspace-host";
import { Button } from "@crmpro/ui/button";
import { FormAlert, focusFirstError } from "@crmpro/ui/field";
import { Skeleton } from "@crmpro/ui/skeleton";
import { acceptInvitation, getInvitation } from "@/features/auth/recovery-api";
import { ApiError } from "@/lib/api/client";
import { AuthCard } from "./auth-card";
import {
  NEW_PASSWORD_FIELD_IDS,
  NewPasswordFields,
  validateNewPassword,
  type NewPasswordErrors,
} from "./new-password-fields";

export function AcceptInvitePage() {
  const token = useSearchParams().get("token") ?? "";
  const invitation = useQuery({
    queryKey: ["auth", "invitation", token],
    queryFn: () => getInvitation(token),
    enabled: token.length > 0,
    retry: false,
  });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<NewPasswordErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  if (!token || invitation.isError) {
    return (
      <AuthCard
        title="This invitation can't be used"
        description="It may have expired, been replaced by a newer one, or already been accepted. Ask whoever invited you to send it again."
      >
        <span />
      </AuthCard>
    );
  }

  if (invitation.isLoading || !invitation.data) {
    return (
      <AuthCard title="Opening your invitation…" showBackLink={false}>
        <Skeleton className="h-24 w-full" />
      </AuthCard>
    );
  }

  const info = invitation.data;

  if (done) {
    return (
      <AuthCard
        title={`Welcome to ${info.workspaceName}`}
        description={
          <>
            Your account is ready. Sign in as{" "}
            <span className="font-medium text-foreground">{info.email}</span>.
          </>
        }
        showBackLink={false}
      >
        <Button asChild className="w-full">
          <a href={workspaceLoginHref(info.workspaceSlug)}>Sign in</a>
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
      await acceptInvitation({ token, password });
      setDone(true);
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title={`Join ${info.workspaceName}`}
      description={
        <>
          Hi {info.name} — choose a password for{" "}
          <span className="font-medium text-foreground">{info.email}</span> to activate your account.
        </>
      }
      showBackLink={false}
    >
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
          {submitting ? "Activating…" : "Activate my account"}
        </Button>
      </form>
    </AuthCard>
  );
}
