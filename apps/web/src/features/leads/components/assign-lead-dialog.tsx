"use client";

import { useState } from "react";
import { Button } from "@crmpro/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@crmpro/ui/dialog";
import { Label } from "@crmpro/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@crmpro/ui/select";
import { Skeleton } from "@crmpro/ui/skeleton";
import { useLead, useLeadUsers } from "@/features/leads/hooks";
import { useAssignLead, useBulkAssignLeads } from "@/features/leads/mutations";
import { useLeadsTableStore } from "@/features/leads/stores/leads-table-store";
import {
  type AssignDialogLead,
  type LeadTargets,
  useLeadUiStore,
} from "@/features/leads/stores/lead-ui-store";
import type { LeadAssigneeSummary } from "@/features/leads/types";
import { usePermissions } from "@/hooks/use-permissions";
import { formatNumber } from "@/lib/format";

/**
 * Assign or reassign one lead, or many. A single lead opens on its current
 * owner (labelled), Assign stays off until a different person is picked,
 * and taking the owner away is its own confirmed action.
 */
export function AssignLeadDialog() {
  const assignDialog = useLeadUiStore((s) => s.assignDialog);
  const closeAssignDialog = useLeadUiStore((s) => s.closeAssignDialog);
  const { can } = usePermissions();

  if (!can("lead.assign")) return null;

  return (
    <Dialog
      open={Boolean(assignDialog)}
      onOpenChange={(next) => !next && closeAssignDialog()}
    >
      <DialogContent className="sm:max-w-sm">
        {assignDialog ? (
          <AssignLeadContent target={assignDialog} onDone={closeAssignDialog} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

interface AssignTarget extends LeadTargets {
  lead?: AssignDialogLead;
}

/** Waits for the single lead's owner (when the opener didn't pass it) before showing the picker. */
function AssignLeadContent({
  target,
  onDone,
}: {
  target: AssignTarget;
  onDone: () => void;
}) {
  const isBulk = Boolean(target.matching) || target.leadIds.length > 1;
  const singleLeadId = isBulk ? undefined : target.leadIds[0];
  const needsLookup = Boolean(singleLeadId) && !target.lead;
  const leadQuery = useLead(needsLookup ? singleLeadId : undefined);

  const lead: AssignDialogLead | undefined =
    target.lead ??
    (leadQuery.data
      ? { name: leadQuery.data.fullName, assignee: leadQuery.data.assignee }
      : undefined);

  if (needsLookup && !lead) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Assign lead</DialogTitle>
          <DialogDescription>
            {leadQuery.isError ? "Could not load this lead." : "Loading the current owner…"}
          </DialogDescription>
        </DialogHeader>
        <Skeleton className="h-9 w-full" />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
        </DialogFooter>
      </>
    );
  }

  return <AssignLeadForm target={target} lead={isBulk ? undefined : lead} onDone={onDone} />;
}

function AssignLeadForm({
  target,
  lead,
  onDone,
}: {
  target: AssignTarget;
  lead: AssignDialogLead | undefined;
  onDone: () => void;
}) {
  const clearRowSelection = useLeadsTableStore((s) => s.clearRowSelection);
  const users = useLeadUsers();
  const assignLead = useAssignLead();
  const bulkAssign = useBulkAssignLeads();

  const currentOwner: LeadAssigneeSummary | null = lead?.assignee ?? null;
  const [userId, setUserId] = useState<string>(currentOwner?.id ?? "");
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const { leadIds, matching } = target;
  const count = matching?.count ?? leadIds.length;
  const isBulk = !lead;
  const pending = assignLead.isPending || bulkAssign.isPending;
  const changed = userId !== "" && userId !== currentOwner?.id;

  // The current owner is always listed (and first), even if inactive or out
  // of the loaded list, so the picker never shows a blank or wrong owner.
  const people = [
    ...(currentOwner ? [currentOwner] : []),
    ...(users.data ?? []).filter((user) => user.id !== currentOwner?.id),
  ];

  const submit = async (targetUserId: string | null) => {
    try {
      if (matching) {
        await bulkAssign.mutateAsync({
          selection: { filters: matching.filters },
          userId: targetUserId,
        });
        clearRowSelection();
      } else if (isBulk) {
        await bulkAssign.mutateAsync({ selection: { leadIds }, userId: targetUserId });
        clearRowSelection();
      } else if (leadIds[0]) {
        await assignLead.mutateAsync({ leadId: leadIds[0], userId: targetUserId });
      }
      onDone();
    } catch {
      // Error toast is handled by useApiMutation
    }
  };

  if (confirmingRemove) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Remove owner?</DialogTitle>
          <DialogDescription>
            {lead
              ? `${lead.name} goes back to the unassigned pool${currentOwner ? ` and ${currentOwner.name} stops owning it` : ""}. Its open next steps go with it.`
              : `${formatNumber(count)} leads go back to the unassigned pool, with their open next steps.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmingRemove(false)}
            disabled={pending}
          >
            Keep owner
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => void submit(null)}
            disabled={pending}
          >
            {pending ? "Removing…" : "Remove owner"}
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {isBulk
            ? `Assign ${formatNumber(count)} leads`
            : currentOwner
              ? `Reassign ${lead.name}`
              : `Assign ${lead.name}`}
        </DialogTitle>
        <DialogDescription>
          {matching
            ? "Every lead matching the current filters goes to the person you pick. Their open next steps move with them."
            : isBulk
              ? "Choose who owns these leads. Open next steps move with the leads."
              : currentOwner
                ? `${currentOwner.name} owns this lead now. Pick someone else to hand it over; open next steps move with it.`
                : "No one owns this lead yet. Open next steps move to the person you pick."}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="assign-lead-person">Assign to</Label>
        <Select value={userId} onValueChange={setUserId}>
          <SelectTrigger id="assign-lead-person" className="w-full">
            <SelectValue placeholder={users.isLoading ? "Loading people…" : "Choose a person"} />
          </SelectTrigger>
          <SelectContent>
            {people.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.id === currentOwner?.id ? (
                  <span className="flex items-center gap-1.5">
                    {person.name}
                    <span className="text-xs text-muted-foreground">· Current owner</span>
                  </span>
                ) : (
                  person.name
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!users.isLoading && people.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No active team members. Add users in Settings → Team.
          </p>
        ) : null}
      </div>

      <DialogFooter className="sm:justify-between">
        {currentOwner || isBulk ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmingRemove(true)}
            disabled={pending}
          >
            Remove owner
          </Button>
        ) : (
          <span />
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void submit(userId)}
            disabled={pending || !changed}
          >
            {pending ? "Assigning…" : currentOwner ? "Reassign" : "Assign"}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
