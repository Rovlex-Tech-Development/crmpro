import type { Metadata } from "next";
import { ContractDetailPage } from "@/features/contracts/components/contract-detail-page";

export const metadata: Metadata = { title: "Contract" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <ContractDetailPage contractId={id} />;
}
