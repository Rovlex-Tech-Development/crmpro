import type { Metadata } from "next";
import { ForbiddenView } from "./forbidden-view";

export const metadata: Metadata = { title: "Access denied" };

export default function ForbiddenPage() {
  return <ForbiddenView />;
}
