import type { Metadata } from "next";
import { CreateTenantForm } from "@/features/tenants/components/create-tenant-dialog";

export const metadata: Metadata = { title: "New tenant" };

export default function Page() {
  return <CreateTenantForm />;
}
