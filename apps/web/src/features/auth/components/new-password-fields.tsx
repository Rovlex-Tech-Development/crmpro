"use client";

import { FormField } from "@crmpro/ui/field";
import { Input } from "@crmpro/ui/input";
import { isValidPassword, PASSWORD_HINT } from "@/features/users/utils/password";

export type NewPasswordErrors = { password?: string; confirm?: string };

export const NEW_PASSWORD_FIELD_IDS = {
  password: "new-password",
  confirm: "confirm-password",
};

/** Checked on submit by reset-password and accept-invite. */
export function validateNewPassword(
  password: string,
  confirm: string,
): NewPasswordErrors {
  const errors: NewPasswordErrors = {};
  if (!password) errors.password = "Choose a password.";
  else if (!isValidPassword(password)) {
    errors.password =
      "Use 8–128 characters with an uppercase letter, a lowercase letter and a number.";
  }
  if (!confirm) errors.confirm = "Type the password again.";
  else if (confirm !== password) errors.confirm = "Passwords don't match.";
  return errors;
}

export function NewPasswordFields({
  password,
  confirm,
  errors,
  onPasswordChange,
  onConfirmChange,
  disabled,
}: {
  password: string;
  confirm: string;
  errors: NewPasswordErrors;
  onPasswordChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-4">
      <FormField
        id={NEW_PASSWORD_FIELD_IDS.password}
        label="New password"
        hint={errors.password ? undefined : PASSWORD_HINT}
        error={errors.password}
      >
        {(control) => (
          <Input
            {...control}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => onPasswordChange(event.target.value)}
            disabled={disabled}
            autoFocus
          />
        )}
      </FormField>
      <FormField
        id={NEW_PASSWORD_FIELD_IDS.confirm}
        label="Confirm password"
        error={errors.confirm}
      >
        {(control) => (
          <Input
            {...control}
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => onConfirmChange(event.target.value)}
            disabled={disabled}
          />
        )}
      </FormField>
    </div>
  );
}
