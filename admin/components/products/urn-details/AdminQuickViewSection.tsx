"use client";

import { Award, Check, Download, Eye, FileText, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import {
  Button,
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableElement,
  DataTableEmpty,
  DataTableHead,
  DataTableHeader,
  DataTableHeaderRow,
  DataTableRow,
  DataTableScroll,
  DataTableToolbar,
  DataTableToolbarTitle,
  PageCard,
} from "@/components/ds";
import { StatusPill } from "@/components/portal-shell";
import type { ReadOnlyUrnAllDocumentsRow } from "@/components/products/uncertified/urn-process-blocks";
import { cn } from "@/lib/cn";
import type { WorkflowStepState } from "@/lib/urnWorkflowSteps";
import { AdminActivityTimeline } from "./AdminActivityTimeline";
import type { UrnActivityLogItem } from "@/lib/urnActivityLog";

export type AdminQuickViewProductRow = {
  eoi: string;
  product?: string;
  units: number;
  statusLabel: string;
  statusTone: "pending" | "success" | "destructive" | "neutral" | "info";
};

export type AdminQuickViewManufacturingRow = {
  eoiNo: string;
  plantName: string;
  plantLocation: string;
  productName?: string;
};

type WorkflowStep = {
  label: string;
  status: WorkflowStepState;
};

type AdminQuickViewSectionProps = {
  urn: string;
  categoryName: string;
  productsCount: number;
  registrationFee: string;
  certificationFee: string;
  documentsCount: number;
  workflowSteps: WorkflowStep[];
  currentWorkflowIndex: number;
  productRows: AdminQuickViewProductRow[];
  manufacturingRows: AdminQuickViewManufacturingRow[];
  documentRows: ReadOnlyUrnAllDocumentsRow[];
  activityLogs: UrnActivityLogItem[];
  activityLogsLoading?: boolean;
  vendorRejectedProposal?: boolean;
  urnStatus: number | null;
  actionPanelSlot?: ReactNode;
  assessmentReportSlot?: ReactNode;
  vendorDetailsSlot?: ReactNode;
  documentsToolbar?: ReactNode;
  onViewDocument: (previewUrl: string, fileName: string) => void;
  onDownloadDocument: (previewUrl: string, fileName: string) => void;
  isCertified?: boolean;
};

function workflowProgressPercent(currentIndex: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  return Math.round(((currentIndex + 1) / totalSteps) * 100);
}

function WorkflowStepper({
  steps,
  progressPercent,
}: {
  steps: WorkflowStep[];
  progressPercent: number;
}) {
  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Overall progress</p>
        <span className="text-sm font-medium tabular-nums text-foreground">{progressPercent}%</span>
      </div>
      <div className="mb-3 h-1 w-full overflow-hidden rounded-full border border-border-subtle bg-surface">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <ol className="flex flex-wrap gap-2">
        {steps.map((step, index) => {
          const state =
            step.status === "completed" ? "done" : step.status === "current" ? "current" : "upcoming";
          return (
            <li
              key={step.label}
              className={cn(
                "flex min-w-[7rem] flex-1 flex-col items-center gap-2 rounded-lg border px-2.5 py-2.5 text-center text-[11px] transition-colors duration-200",
                state === "done" && "border-success/30 bg-success-soft/40",
                state === "current" && "border-primary/30 bg-primary-soft/40",
                state === "upcoming" && "border-border-subtle text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-7 place-items-center rounded-full text-xs font-semibold",
                  state === "done" && "bg-success text-white",
                  state === "current" && "bg-primary text-primary-foreground",
                  state === "upcoming" &&
                    "border border-border-subtle bg-surface text-muted-foreground"
                )}
              >
                {state === "done" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : state === "current" ? (
                  <RefreshCw className="h-3.5 w-3.5" />
                ) : (
                  index + 1
                )}
              </span>
              <span className="font-medium leading-tight">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function OverviewItem({
  label,
  value,
  hint,
  mono,
}: {
  label: string;
  value: string;
  hint?: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-md border border-border-subtle bg-surface px-3 py-2 shadow-[var(--shadow-xs)]">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 text-sm font-semibold tabular-nums text-foreground",
          mono && "font-mono text-[13px]"
        )}
      >
        {value}
      </dd>
      {hint ? <dd className="text-[11px] text-muted-foreground">{hint}</dd> : null}
    </div>
  );
}

export function AdminQuickViewSection({
  urn,
  categoryName,
  productsCount,
  registrationFee,
  certificationFee,
  documentsCount,
  workflowSteps,
  currentWorkflowIndex,
  productRows,
  manufacturingRows,
  documentRows,
  activityLogs,
  activityLogsLoading = false,
  vendorRejectedProposal = false,
  urnStatus,
  actionPanelSlot,
  assessmentReportSlot,
  vendorDetailsSlot,
  documentsToolbar,
  onViewDocument,
  onDownloadDocument,
  isCertified = false,
}: AdminQuickViewSectionProps) {
  const progressPercent = workflowProgressPercent(currentWorkflowIndex, workflowSteps.length);

  return (
    <div className="space-y-6">
      <PageCard
        title="Certification status"
        description="Track progress from registration to completion."
      >
        <WorkflowStepper steps={workflowSteps} progressPercent={progressPercent} />
      </PageCard>

      {actionPanelSlot ? <div className="space-y-3">{actionPanelSlot}</div> : null}

      {assessmentReportSlot}

      <PageCard title="Project overview" description="Summary details for this certification batch.">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <OverviewItem label="URN" value={urn} mono />
          <OverviewItem label="Category" value={categoryName} />
          <OverviewItem label="Products" value={String(productsCount)} hint="Under this URN" />
          <OverviewItem label="Registration fees" value={registrationFee} />
          <OverviewItem label="Certification fee" value={certificationFee} />
          <OverviewItem label="Documents uploaded" value={String(documentsCount)} />
        </dl>
      </PageCard>

      <AdminActivityTimeline
        logs={activityLogs}
        loading={activityLogsLoading}
        vendorRejectedProposal={vendorRejectedProposal}
        urnStatus={urnStatus}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <DataTable>
          <DataTableToolbar>
            <DataTableToolbarTitle title="Products" description={`${productRows.length} EOI(s)`} />
          </DataTableToolbar>
          <DataTableScroll>
            <DataTableElement minWidth={360}>
              <DataTableHeader sticky>
                <DataTableHeaderRow tinted>
                  <DataTableHead>EOI number</DataTableHead>
                  <DataTableHead>Units</DataTableHead>
                  <DataTableHead>Status</DataTableHead>
                </DataTableHeaderRow>
              </DataTableHeader>
              <DataTableBody>
                {productRows.length === 0 ? (
                  <DataTableEmpty colSpan={3}>No products in this batch.</DataTableEmpty>
                ) : (
                  productRows.map((row) => (
                    <DataTableRow key={row.eoi} interactive>
                      <DataTableCell variant="mono" className="font-medium text-primary">
                        <div>
                          <p>{row.eoi}</p>
                          {row.product ? (
                            <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                              {row.product}
                            </p>
                          ) : null}
                        </div>
                      </DataTableCell>
                      <DataTableCell className="tabular-nums">{row.units}</DataTableCell>
                      <DataTableCell>
                        <StatusPill tone={row.statusTone}>{row.statusLabel}</StatusPill>
                      </DataTableCell>
                    </DataTableRow>
                  ))
                )}
              </DataTableBody>
            </DataTableElement>
          </DataTableScroll>
        </DataTable>

        <PageCard title="Documents" description="Files uploaded across certification sections.">
          {documentsToolbar ? <div className="mb-3">{documentsToolbar}</div> : null}
          {documentRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
          ) : (
            <ul className="space-y-2">
              {documentRows.map((doc, index) => (
                <li
                  key={`${doc.storedName}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-surface px-3 py-1.5 text-[13px] transition-colors duration-200 hover:bg-primary-soft/40 hover:shadow-[var(--shadow-xs)]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate text-foreground">{doc.originalName}</span>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {doc.previewUrl ? (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          aria-label={`View ${doc.originalName}`}
                          onClick={() => onViewDocument(doc.previewUrl, doc.originalName)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          aria-label={`Download ${doc.originalName}`}
                          onClick={() => onDownloadDocument(doc.previewUrl, doc.originalName)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </PageCard>
      </div>

      {vendorDetailsSlot}

      <DataTable>
        <DataTableToolbar>
          <DataTableToolbarTitle
            title="Manufacturing units"
            description="Plant details linked to product EOIs"
          />
        </DataTableToolbar>
        <DataTableScroll>
          <DataTableElement minWidth={520}>
            <DataTableHeader sticky>
              <DataTableHeaderRow tinted>
                <DataTableHead>EOI number</DataTableHead>
                <DataTableHead>Plant name</DataTableHead>
                <DataTableHead>Plant location</DataTableHead>
              </DataTableHeaderRow>
            </DataTableHeader>
            <DataTableBody>
              {manufacturingRows.length === 0 ? (
                <DataTableEmpty colSpan={3}>No manufacturing units recorded.</DataTableEmpty>
              ) : (
                manufacturingRows.map((unit, index) => (
                  <DataTableRow key={`${unit.eoiNo}-${index}`} interactive>
                    <DataTableCell variant="mono" className="font-medium text-primary">
                      <div>
                        <p>{unit.eoiNo}</p>
                        {unit.productName && unit.productName !== "-" ? (
                          <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                            {unit.productName}
                          </p>
                        ) : null}
                      </div>
                    </DataTableCell>
                    <DataTableCell>{unit.plantName}</DataTableCell>
                    <DataTableCell variant="muted">{unit.plantLocation}</DataTableCell>
                  </DataTableRow>
                ))
              )}
            </DataTableBody>
          </DataTableElement>
        </DataTableScroll>
      </DataTable>

      {isCertified ? (
        <div className="flex items-center justify-center rounded-lg border border-success/30 bg-success-soft/30 p-6 text-center">
          <div>
            <Award className="mx-auto h-8 w-8 text-success" />
            <p className="mt-2 text-sm font-semibold text-foreground">Certification complete</p>
            <p className="mt-1 text-xs text-muted-foreground">
              This product batch has completed all workflow steps.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
