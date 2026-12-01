"use client";

import { DataTable } from "@/components/data-table/data-table";
import { useDataTable } from "@/components/data-table/use-data-table";
import { ContextMenu, ContextMenuTrigger } from "@crmpro/ui/context-menu";
import { ProjectRowContextMenu } from "@/features/projects/components/project-row-actions";
import { useMemo } from "react";
import { useDealCatalogStats } from "@/features/deals/hooks";
import { buildProjectColumns } from "@/features/projects/table/columns";
import type { Project, ProjectsSortField } from "@/features/projects/types";

interface ProjectsTableProps {
  projects: Project[];
  sortBy: ProjectsSortField;
  sortOrder: "asc" | "desc";
  onSortChange: (sortBy: ProjectsSortField, sortOrder: "asc" | "desc") => void;
  highlightedProjectId?: string | null;
  onOpenProject?: (projectId: string) => void;
}

export function ProjectsTable({
  projects,
  sortBy,
  sortOrder,
  onSortChange,
  highlightedProjectId,
  onOpenProject,
}: ProjectsTableProps) {
  const dealStats = useDealCatalogStats();
  const columns = useMemo(() => buildProjectColumns(dealStats), [dealStats]);
  const table = useDataTable({ data: projects, columns });

  return (
    <DataTable
      table={table}
      minWidth={820}
      sortBy={sortBy}
      sortOrder={sortOrder}
      onSortChange={onSortChange}
      highlightedRowId={highlightedProjectId}
      onRowClick={onOpenProject ? (project) => onOpenProject(project.id) : undefined}
      rowClassName={(project) => !project.isActive && "opacity-70"}
      aria-label="Projects"
      renderRow={(row, tr) => (
        <ContextMenu>
          <ContextMenuTrigger asChild>{tr}</ContextMenuTrigger>
          <ProjectRowContextMenu project={row.original} />
        </ContextMenu>
      )}
    />
  );
}
