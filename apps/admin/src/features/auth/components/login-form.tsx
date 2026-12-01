"use client";

import { useState } from "react";
import { AppIcons } from "@/components/icons/app-icons";
import { Button } from "@crmpro/ui/button";
import {
  FormAlert,
  FormField,
  focusFirstError,
  isEmailAddress,
} from "@crmpro/ui/field";
import { Input } from "@crmpro/ui/input";
import { useLogin } from "@/features/auth/hooks/use-auth-actions";

type LoginErrors = { email?: string; password?: string };

const FIELD_IDS = { email: "email", password: "password" };

function validate(email: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  if (!email.trim()) errors.email = "Enter your email address.";
  else if (!isEmailAddress(email)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const { login, isSubmitting, error, clearError } = useLogin();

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
          clearError();
          focusFirstError(next, FIELD_IDS);
          return;
        }
        void login(email.trim(), password);
      }}
    >
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Admin sign in</h1>
        <p className="text-sm text-muted-foreground">
          Sign in with your Nomow platform credentials.
        </p>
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
                  setEmail(event.target.value);
                  setErrors((current) => ({ ...current, email: undefined }));
                }}
                placeholder="you@nomow.app"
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
                  setPassword(event.target.value);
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
    </form>
  );
}
