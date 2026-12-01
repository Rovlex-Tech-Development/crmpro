import { ProjectsPage } from "@/features/projects/components/projects-page";
import { routeMetadata } from "@/lib/page-metadata";

export const metadata = routeMetadata("/projects");

export default function Page() {
  return <ProjectsPage />;
}
