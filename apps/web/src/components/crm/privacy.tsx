"use client";

import { useCallback, useSyncExternalStore } from "react";
import { AppIcons } from "@/components/icons/app-icons";
import { Button } from "@crmpro/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

/**
 * Privacy for money figures (revenue, commission) on My performance and
 * Today's targets card. Amounts show by default; "Hide amounts" swaps them
 * for "•••" so someone passing by a screen can't read them. Counts (deals,
 * visits, calls), labels, bars and charts stay visible.
 *
 * The choice is remembered per user in this browser and shared by every
 * page, so hiding amounts on Today hides them on My performance too.
 */

const STORAGE_PREFIX = "crmpro:privacy:";

function storageKey(userId: string | undefined) {
  return `${STORAGE_PREFIX}${userId ?? "anon"}:v1`;
}

/** This tab's view of the stored choice; also works when storage is blocked. */
const memory = new Map<string, boolean>();
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed the choice: forget the cached value and re-read.
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(STORAGE_PREFIX)) {
      memory.clear();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function readHidden(key: string): boolean {
  const cached = memory.get(key);
  if (cached !== undefined) return cached;
  let stored = false;
  try {
    stored = window.localStorage.getItem(key) === "hidden";
  } catch {
    // Private mode / blocked storage: amounts show.
  }
  memory.set(key, stored);
  return stored;
}

function writeHidden(key: string, hidden: boolean) {
  memory.set(key, hidden);
  try {
    if (hidden) window.localStorage.setItem(key, "hidden");
    else window.localStorage.removeItem(key);
  } catch {
    // The choice lasts for this tab only.
  }
  notify();
}

interface PrivacyState {
  /** Money figures are masked. */
  hidden: boolean;
  toggle: () => void;
}

export function usePrivacy(): PrivacyState {
  const userId = useAuthStore((state) => state.user?.id);
  const key = storageKey(userId);
  const hidden = useSyncExternalStore(
    subscribe,
    () => readHidden(key),
    () => false,
  );
  const toggle = useCallback(() => writeHidden(key, !readHidden(key)), [key]);
  return { hidden, toggle };
}

/**
 * The toggle: "Hide amounts" / "Show amounts". `compact` is an icon-only
 * button for card headers (the label stays for screen readers).
 */
export function PrivacyToggle({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { hidden, toggle } = usePrivacy();
  const Icon = hidden ? AppIcons.eye : AppIcons.eyeOff;
  const label = hidden ? "Show amounts" : "Hide amounts";
  if (compact) {
    return (
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        className={cn("text-muted-foreground", className)}
        aria-label={label}
        title={label}
        onClick={toggle}
      >
        <Icon className="size-3.5" />
      </Button>
    );
  }
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className={cn("gap-1.5 text-muted-foreground", className)}
      onClick={toggle}
    >
      <Icon className="size-4" />
      {label}
    </Button>
  );
}

/** One money figure inline: "•••" while amounts are hidden. */
export function PrivateText({ children }: { children: React.ReactNode }) {
  const { hidden } = usePrivacy();
  if (!hidden) return <>{children}</>;
  return (
    <span className="tracking-widest select-none">
      <span aria-hidden>•••</span>
      <span className="sr-only">Hidden</span>
    </span>
  );
}
