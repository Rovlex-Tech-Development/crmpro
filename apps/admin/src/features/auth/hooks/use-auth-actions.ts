"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { authApi } from "@/features/auth/api";
import { hydrateAuthAfterLogin } from "@/features/auth/session";
import { getQueryClient } from "@/lib/query/query-client";
import { useAuthStore } from "@/stores/auth-store";
import { clearSupportDrafts } from "@/lib/support-drafts";

/**
 * A failed sign-in is returned as `error` for the form to show inline; the
 * redirect is the confirmation of a good one.
 */
export function useLogin() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function login(email: string, password: string) {
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await authApi.login({ email, password });
      await hydrateAuthAfterLogin(result.accessToken);
      router.replace("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Unable to sign in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return { login, isSubmitting, error, clearError: () => setError(null) };
}

export function useLogout() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const router = useRouter();

  async function logout() {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if the API call fails.
    } finally {
      clearAuth();
      getQueryClient()?.clear();
      clearSupportDrafts();
      setIsLoggingOut(false);
      router.replace("/login");
    }
  }

  return { logout, isLoggingOut };
}
