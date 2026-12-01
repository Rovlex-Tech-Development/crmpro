"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ADMIN_PERMISSIONS } from "@crmpro/shared";
import { BRAND_DOMAIN } from "@crmpro/shared/brand";
import { AppIcons } from "@/components/icons/app-icons";
import { Button } from "@crmpro/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@crmpro/ui/card";
import {
  FieldError,
  FormField,
  focusFirstError,
  isEmailAddress,
} from "@crmpro/ui/field";
import { Input } from "@crmpro/ui/input";
import { Label } from "@crmpro/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@crmpro/ui/select";
import { useActiveContracts } from "@/features/tenants/hooks";
import { useCreateTenant } from "@/features/tenants/mutations";
import {
  isValidPassword,
  isReservedSlug,
  isValidSlug,
  PASSWORD_HINT,
  SLUG_HINT,
  slugifyName,
  WORKSPACE_PREFIX_MAX_LENGTH,
} from "@/features/tenants/utils/password";
import { usePermissions } from "@/hooks/use-permissions";
import { PAYMENT_FREQUENCY_PERIODS } from "@/features/contracts/types";
import { formatMoney } from "@/lib/format";

type TenantFormErrors = Partial<
  Record<
    | "contract"
    | "name"
    | "slug"
    | "ownerFullName"
    | "ownerEmail"
    | "ownerPassword"
    | "confirmPassword",
    string
  >
>;

/** Field order for focusing the first error. */
const FIELD_IDS = {
  contract: "tenant-contract",
  name: "tenant-name",
  slug: "tenant-slug",
  ownerFullName: "owner-full-name",
  ownerEmail: "owner-email",
  ownerPassword: "owner-password",
  confirmPassword: "owner-confirm-password",
};

function slugError(slug: string): string | undefined {
  if (!slug) return "Choose a workspace address.";
  if (isReservedSlug(slug)) return "This address is reserved; choose another.";
  if (!isValidSlug(slug)) {
    return `Use lowercase letters, numbers and single hyphens (2–${WORKSPACE_PREFIX_MAX_LENGTH} characters).`;
  }
  return undefined;
}

/**
 * Full-page create form (used at /tenants/new).
 * Named dialog historically; provision flow is a dedicated page.
 */
export function CreateTenantDialog() {
  return <CreateTenantForm />;
}

export function CreateTenantForm() {
  const router = useRouter();
  const { can } = usePermissions();
  const createTenant = useCreateTenant();
  const { data: contractsData, isLoading: contractsLoading } =
    useActiveContracts({ enabled: can(ADMIN_PERMISSIONS.TENANT_CREATE) });

  const [contractId, setContractId] = useState<string>();
  const [name, setName] = useState("");
  const [customSlug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [ownerFullName, setOwnerFullName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<TenantFormErrors>({});

  const contracts = contractsData?.items ?? [];
  // Follows the name until the user edits the slug themselves.
  const slug = slugTouched ? customSlug : slugifyName(name);
  const slugValid = isValidSlug(slug);
  // Shown live while typing; on submit an empty slug is an error too.
  const liveSlugError = slug ? slugError(slug) : undefined;

  if (!can(ADMIN_PERMISSIONS.TENANT_CREATE)) {
    return (
      <div className="space-y-4 px-6 py-5 md:px-8">
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-destructive">Access denied</CardTitle>
            <CardDescription>
              Your admin role can&apos;t create workspaces. Ask a super admin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild>
              <Link href="/tenants">Back to tenants</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const clearError = (field: keyof TenantFormErrors) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

  const validate = (): TenantFormErrors => {
    const next: TenantFormErrors = {};
    if (!contractId) next.contract = "Choose the contract this workspace runs on.";
    if (name.trim().length < 2) next.name = "Enter the agency name (at least 2 characters).";
    next.slug = slugError(slug);
    if (ownerFullName.trim().length < 2) {
      next.ownerFullName = "Enter the owner's full name (at least 2 characters).";
    }
    if (!ownerEmail.trim()) next.ownerEmail = "Enter the owner's email address.";
    else if (!isEmailAddress(ownerEmail)) next.ownerEmail = "Enter a valid email address.";
    if (!ownerPassword) next.ownerPassword = "Choose a password for the owner.";
    else if (!isValidPassword(ownerPassword)) next.ownerPassword = `Use ${PASSWORD_HINT}`;
    if (!confirmPassword) next.confirmPassword = "Type the password again.";
    else if (confirmPassword !== ownerPassword) next.confirmPassword = "Passwords do not match.";
    return next;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (createTenant.isPending) return;
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      focusFirstError(next, FIELD_IDS);
      return;
    }
    if (!contractId) return;

    const result = await createTenant.mutateAsync({
      contractId,
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      ownerFullName: ownerFullName.trim(),
      ownerEmail: ownerEmail.trim().toLowerCase(),
      ownerPassword,
    });

    router.push(`/tenants/${result.tenant.id}`);
  };

  return (
    <div className="space-y-4 px-6 py-5 md:px-8">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon-sm" className="mt-0.5" asChild>
          <Link href="/tenants" aria-label="Back to tenants">
            <AppIcons.arrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            New tenant
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Provision an agency workspace from an active contract
          </p>
        </div>
      </div>

      <Card className="max-w-xl border-border/60 shadow-sm">
        <CardHeader className="border-b border-border/50 pb-4">
          <CardTitle className="text-base">Workspace details</CardTitle>
          <CardDescription>
            Link a contract, set the agency identity, and create the owner
            account.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={FIELD_IDS.contract}>Contract</Label>
              <Select
                value={contractId}
                onValueChange={(value) => {
                  setContractId(value);
                  clearError("contract");
                }}
                disabled={contractsLoading}
              >
                <SelectTrigger
                  id={FIELD_IDS.contract}
                  className="w-full"
                  aria-invalid={errors.contract ? true : undefined}
                  aria-describedby={
                    errors.contract ? `${FIELD_IDS.contract}-error` : undefined
                  }
                >
                  <SelectValue
                    placeholder={
                      contractsLoading
                        ? "Loading contracts..."
                        : "Select active contract"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {contracts.map((contract) => (
                    <SelectItem key={contract.id} value={contract.id}>
                      <span className="flex flex-col gap-0.5 text-left">
                        <span>
                          {contract.contractName?.trim() ||
                            `${contract.planName} contract`}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {contract.planName} ·{" "}
                          {formatMoney(
                            contract.agreedPrice,
                            contract.currency,
                            PAYMENT_FREQUENCY_PERIODS[contract.paymentFrequency],
                          )}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!contractsLoading && contracts.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No active contracts available. Create or activate a contract
                  first.
                </p>
              ) : null}
              {errors.contract ? (
                <FieldError id={`${FIELD_IDS.contract}-error`}>
                  {errors.contract}
                </FieldError>
              ) : null}
            </div>

            <FormField id={FIELD_IDS.name} label="Agency name" error={errors.name}>
              {(control) => (
                <Input
                  {...control}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    clearError("name");
                    if (!slugTouched) clearError("slug");
                  }}
                  maxLength={150}
                  autoFocus
                />
              )}
            </FormField>

            <FormField
              id={FIELD_IDS.slug}
              label="Workspace address"
              error={errors.slug ?? liveSlugError}
              hint={
                <>
                  Signs in at{" "}
                  <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[11px]">
                    {/* Echo the address only once it is one. */}
                    {slugValid ? `${slug}-xxxx.${BRAND_DOMAIN}` : `…${BRAND_DOMAIN}`}
                  </code>
                  . {SLUG_HINT}
                </>
              }
            >
              {(control) => (
                <Input
                  {...control}
                  value={slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value.toLowerCase());
                    clearError("slug");
                  }}
                  maxLength={WORKSPACE_PREFIX_MAX_LENGTH}
                  autoComplete="off"
                />
              )}
            </FormField>

            <div className="border-t border-border/50 pt-4">
              <p className="mb-3 text-sm font-medium text-foreground">
                Owner account
              </p>
              <div className="space-y-4">
                <FormField
                  id={FIELD_IDS.ownerFullName}
                  label="Full name"
                  error={errors.ownerFullName}
                >
                  {(control) => (
                    <Input
                      {...control}
                      value={ownerFullName}
                      onChange={(event) => {
                        setOwnerFullName(event.target.value);
                        clearError("ownerFullName");
                      }}
                      maxLength={120}
                    />
                  )}
                </FormField>

                <FormField
                  id={FIELD_IDS.ownerEmail}
                  label="Email"
                  error={errors.ownerEmail}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="email"
                      value={ownerEmail}
                      onChange={(event) => {
                        setOwnerEmail(event.target.value);
                        clearError("ownerEmail");
                      }}
                      autoComplete="off"
                    />
                  )}
                </FormField>

                <FormField
                  id={FIELD_IDS.ownerPassword}
                  label="Password"
                  hint={errors.ownerPassword ? undefined : PASSWORD_HINT}
                  error={errors.ownerPassword}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="password"
                      value={ownerPassword}
                      onChange={(event) => {
                        setOwnerPassword(event.target.value);
                        clearError("ownerPassword");
                      }}
                      autoComplete="new-password"
                    />
                  )}
                </FormField>

                <FormField
                  id={FIELD_IDS.confirmPassword}
                  label="Confirm password"
                  error={errors.confirmPassword}
                >
                  {(control) => (
                    <Input
                      {...control}
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        clearError("confirmPassword");
                      }}
                      autoComplete="new-password"
                    />
                  )}
                </FormField>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" asChild>
                <Link href="/tenants">Cancel</Link>
              </Button>
              <Button type="submit" disabled={createTenant.isPending}>
                {createTenant.isPending ? "Creating..." : "Create tenant"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
