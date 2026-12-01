import Link from "next/link";
import { AppIcons } from "@/components/icons/app-icons";
import { Button } from "@crmpro/ui/button";

/**
 * "No access" message. Signed-in admins see it inside the app shell, so they
 * keep their navigation; signed-out visitors are offered sign-in instead.
 */
export function ForbiddenContent({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <AppIcons.lock className="size-6" stroke={1.75} aria-hidden />
      </span>
      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight">
          {signedIn ? "You don't have access to this page" : "Sign in to continue"}
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {signedIn
            ? "Your role doesn't include this page. Ask a super admin if you need it."
            : "This page is for signed-in Nomow platform admins."}
        </p>
      </div>
      <Button asChild>
        {signedIn ? (
          <Link href="/dashboard">Back to dashboard</Link>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </Button>
    </div>
  );
}
