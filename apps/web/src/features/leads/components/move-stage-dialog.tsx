"use client";

import { useMemo, useState } from "react";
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
import { AppIcons } from "@/components/icons/app-icons";
import { useLead, useLeadFilterOptions } from "@/features/leads/hooks";
import { useBulkMoveLeadsStage, useMoveLeadStage } from "@/features/leads/mutations";
import { useLeadsTableStore } from "@/features/leads/stores/leads-table-store";
import { useLeadUiStore } from "@/features/leads/stores/lead-ui-store";
import { Input } from "@crmpro/ui/input";
import { useNow } from "@/hooks/use-now";
import { usePermissions } from "@/hooks/use-permissions";
import { formatMoney, formatNumber } from "@/lib/format";
import { StageColorDot } from "@/features/leads/utils/stage-color";
import { useAuthStore } from "@/stores/auth-store";
import { LostReasonFields } from "./lost-reason-fields";
import {
  DealFields,
  dealDraftIssue,
  dealDraftToCreateInput,
  emptyDealDraft,
  type DealDraft,
} from "@/features/deals/components/deal-fields";
import { useDealFormOptions } from "@/features/deals/components/use-deal-form-options";
import { useOrganization } from "@/features/organization/hooks";
import {
  dayToIso,
  parseAmount,
  toDateInputValue,
} from "@/features/deals/utils/deal-format";

/** What the success state shows after a deal is recorded. */
interface RecordedDeal {
  leadName: string | null;
  price: number;
  currency: string;
  agentName: string | null;
}

export function MoveStageDialog() {
  const moveStageDialog = useLeadUiStore((s) => s.moveStageDialog);
  const closeMoveStageDialog = useLeadUiStore((s) => s.closeMoveStageDialog);
  const clearRowSelection = useLeadsTableStore((s) => s.clearRowSelection);
  const { pipelines } = useLeadFilterOptions();
  const moveStage = useMoveLeadStage();
  const bulkMoveStage = useBulkMoveLeadsStage();
  const { can } = usePermissions();
  const currentUserName = useAuthStore((s) => s.user?.name ?? null);
  const [pickedStageId, setStageId] = useState<string>();
  const stageId = pickedStageId ?? moveStageDialog?.stageId;
  const [lostReasonId, setLostReasonId] = useState<string>();
  const [lostNote, setLostNote] = useState("");
  // null = untouched: starts from the lead's first project interest.
  const [dealDraft, setDealDraft] = useState<DealDraft | null>(null);
  // Optional: when the contract should be signed (drives the paperwork task).
  const [expectedContractDay, setExpectedContractDay] = useState("");
  // Set after a deal is recorded: the dialog shows a short success state.
  const [recorded, setRecorded] = useState<RecordedDeal | null>(null);
  const now = useNow();
  // Deals are recorded in the workspace currency (Settings → General).
  const { data: organization } = useOrganization();
  const currency = organization?.settings.currency;

  const open = Boolean(moveStageDialog);
  const leadIds = moveStageDialog?.leadIds ?? [];
  const matching = moveStageDialog?.matching;
  const pipelineId = moveStageDialog?.pipelineId;
  const count = matching?.count ?? leadIds.length;
  const isBulk = Boolean(matching) || leadIds.length > 1;
  const pending = moveStage.isPending || bulkMoveStage.isPending;

  const stageOptions = useMemo(() => {
    if (!pipelineId) return [];
    return (
      pipelines.data
        ?.find((pipeline) => pipeline.id === pipelineId)
        ?.stages.map((stage) => ({
          id: stage.id,
          name: stage.name,
          color: stage.color,
          closeType: stage.closeType,
        })) ?? []
    );
  }, [pipelineId, pipelines.data]);

  const targetStage = stageOptions.find((stage) => stage.id === stageId);
  const needsReason = targetStage?.closeType === "LOST";
  const isWon = targetStage?.closeType === "WON";

  // Winning records a deal, so it needs the single lead (project interests,
  // owner, any live deal).
  const singleLeadId = isBulk ? undefined : leadIds[0];
  const { data: lead } = useLead(singleLeadId);
  const liveDeal = lead?.liveDeal ?? null;
  const { projectOptions, agents } = useDealFormOptions(lead, true);
  const draft = dealDraft ?? emptyDealDraft(lead?.projectInterests[0]?.projectId ?? "");
  // Won → another Won stage keeps the live deal; no new details needed.
  const needsDeal = isWon && !isBulk && !liveDeal;
  const dealIssue = needsDeal ? dealDraftIssue(draft) : null;
  // A live deal pins the lead to Won until the deal is cancelled.
  const blockedByDeal = Boolean(liveDeal) && Boolean(targetStage) && !isWon;
  const blockedBulkWin = isWon && isBulk;
  const canRecordDeal = can("deal.write");

  const canSubmit =
    Boolean(stageId) &&
    (!needsReason || Boolean(lostReasonId)) &&
    !blockedByDeal &&
    !blockedBulkWin &&
    (!needsDeal || (canRecordDeal && Boolean(lead) && !dealIssue));

  // Next to the disabled button: what is missing, in a few words.
  const blockedHint = !stageId
    ? "Pick a stage"
    : needsReason && !lostReasonId
      ? "Pick a lost reason"
      : (dealIssue?.message ?? null);

  const handleClose = () => {
    closeMoveStageDialog();
    setStageId(undefined);
    setLostReasonId(undefined);
    setLostNote("");
    setDealDraft(null);
    setExpectedContractDay("");
    setRecorded(null);
  };

  /** Who the deal is credited to: the picked agent, else the lead owner, else the closer. */
  const creditedName = () => {
    if (draft.agentId) {
      return agents?.options.find((agent) => agent.id === draft.agentId)?.name ?? null;
    }
    return lead?.assignee?.name ?? currentUserName;
  };

  const handleSubmit = async () => {
    if (!stageId) return;
    const lost = needsReason
      ? { lostReasonId, lostNote: lostNote.trim() || undefined }
      : undefined;
    const deal = needsDeal
      ? {
          ...dealDraftToCreateInput(draft),
          expectedContractAt: dayToIso(expectedContractDay, now) ?? undefined,
        }
      : undefined;
    try {
      if (matching) {
        await bulkMoveStage.mutateAsync({
          selection: { filters: matching.filters },
          targetStageId: stageId,
          lost,
        });
        clearRowSelection();
      } else if (isBulk) {
        await bulkMoveStage.mutateAsync({ selection: { leadIds }, targetStageId: stageId, lost });
        clearRowSelection();
      } else if (leadIds[0]) {
        await moveStage.mutateAsync({ leadId: leadIds[0], pipelineStageId: stageId, lost, deal });
      }
      if (deal) {
        setRecorded({
          leadName: lead?.fullName ?? null,
          price: parseAmount(draft.price) ?? deal.price,
          currency: currency ?? "EGP",
          agentName: creditedName(),
        });
        return;
      }
      handleClose();
    } catch {
      // Error toast is handled by useApiMutation
    }
  };

  if (!can("lead.update")) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && handleClose()}>
      <DialogContent
        // Header and footer stay put; only the body scrolls, so the Win
        // button is always on screen (a 900px laptop included).
        className={
          "flex max-h-[min(90dvh,calc(100dvh-2rem))] flex-col gap-0 overflow-hidden p-0 max-sm:pb-0 " +
          (needsDeal && !recorded ? "sm:max-w-md" : "sm:max-w-sm")
        }
      >
        {recorded ? (
          <DealRecorded deal={recorded} onDone={handleClose} />
        ) : (
          <>
            <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
              <DialogTitle>
                {isBulk
                  ? `Move ${formatNumber(count)} leads`
                  : needsDeal
                    ? "Record the deal"
                    : "Move stage"}
              </DialogTitle>
              <DialogDescription>
                {matching
                  ? "Every lead matching the current filters moves to this stage."
                  : needsDeal
                    ? `${lead?.fullName ? `${lead.fullName} is won. ` : ""}Record what was sold: it counts toward revenue and targets.`
                    : `Pick the stage for ${isBulk ? "the selected leads" : "this lead"}.`}
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 pb-4">
              <div className="space-y-2">
                <Label>Stage</Label>
                <Select value={stageId} onValueChange={setStageId}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {stageOptions.map((stage) => (
                      <SelectItem key={stage.id} value={stage.id}>
                        <span className="inline-flex items-center gap-2">
                          <StageColorDot color={stage.color} />
                          {stage.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {needsReason ? (
                <LostReasonFields
                  reasonId={lostReasonId}
                  note={lostNote}
                  onReasonChange={setLostReasonId}
                  onNoteChange={setLostNote}
                />
              ) : null}

              {blockedBulkWin ? (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-300">
                  Win leads one at a time so each deal is recorded.
                </p>
              ) : null}

              {blockedByDeal && liveDeal ? (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-300">
                  This lead has an active deal ({formatMoney(liveDeal.price, liveDeal.currency)}).
                  Cancel the deal from the lead first — that re-opens it.
                </p>
              ) : null}

              {isWon && !isBulk && liveDeal ? (
                <p className="text-xs text-muted-foreground">
                  The lead keeps its current deal ({formatMoney(liveDeal.price, liveDeal.currency)}).
                </p>
              ) : null}

              {needsDeal ? (
                canRecordDeal ? (
                  <div className="space-y-3 rounded-lg border border-primary/25 bg-primary/[0.04] p-3 motion-safe:animate-slide-in [--slide:-4px]">
                    <div>
                      <p className="text-sm font-medium">Deal details</p>
                      <p className="text-xs text-muted-foreground">
                        Project, unit type and price are what the sales reports read.
                      </p>
                    </div>
                    <DealFields
                      value={draft}
                      onChange={setDealDraft}
                      projects={projectOptions}
                      agents={agents}
                      currency={currency}
                      issue={dealIssue}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="win-expected-contract-at">
                        Contract expected on <span className="text-muted-foreground">(optional)</span>
                      </Label>
                      <Input
                        id="win-expected-contract-at"
                        type="date"
                        min={toDateInputValue(new Date(now))}
                        value={expectedContractDay}
                        onChange={(event) => setExpectedContractDay(event.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Managers are alerted if the contract isn&apos;t signed by then.
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-800 dark:text-amber-300">
                    You can&apos;t record deals, so you can&apos;t win leads. Ask a manager.
                  </p>
                )
              ) : null}
            </div>

            <DialogFooter className="shrink-0 items-center border-t bg-background px-6 py-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {!pending && !canSubmit && blockedHint ? (
                <p className="text-xs text-muted-foreground sm:mr-auto" aria-live="polite">
                  {blockedHint}
                </p>
              ) : null}
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={pending || !canSubmit}
              >
                {pending ? "Saving…" : needsDeal ? "Win lead" : "Move"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The moment after winning: what was recorded and who gets the credit. */
function DealRecorded({ deal, onDone }: { deal: RecordedDeal; onDone: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 pt-8 pb-6 text-center max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary motion-safe:animate-slide-in [--slide:4px]">
        <AppIcons.check className="size-5" stroke={2} />
      </span>
      <DialogHeader className="items-center pr-0 text-center">
        <DialogTitle>Deal recorded</DialogTitle>
        <DialogDescription>
          {deal.leadName ? `${deal.leadName} is won. ` : ""}It now counts toward revenue and targets.
        </DialogDescription>
      </DialogHeader>
      <dl className="grid w-full grid-cols-2 gap-px overflow-hidden rounded-lg border border-border/60 bg-border/60 text-left">
        <div className="bg-card px-3 py-2.5">
          <dt className="text-[11px] text-muted-foreground">Deal value</dt>
          <dd className="text-base font-semibold tabular-nums">{formatMoney(deal.price, deal.currency)}</dd>
        </div>
        <div className="bg-card px-3 py-2.5">
          <dt className="text-[11px] text-muted-foreground">Credited to</dt>
          <dd className="truncate text-base font-semibold">{deal.agentName ?? "The lead owner"}</dd>
        </div>
      </dl>
      <Button type="button" className="w-full sm:w-auto sm:min-w-32" onClick={onDone} autoFocus>
        Done
      </Button>
    </div>
  );
}
