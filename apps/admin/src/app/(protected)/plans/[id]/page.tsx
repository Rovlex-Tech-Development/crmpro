import type { Metadata } from "next";
import { PlanDetailPage } from "@/features/plans/components/plan-detail-page";

export const metadata: Metadata = { title: "Plan" };

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  return <PlanDetailPage planId={id} />;
}
