'use client';

import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableElement,
  DataTableHead,
  DataTableHeader,
  DataTableHeaderRow,
  DataTableRow,
  DataTableScroll,
  DataTableToolbar,
  DataTableToolbarTitle,
} from '@/components/ds';
import { StatusPill } from '@/components/portal-shell';
import {
  formatVendorActivityName,
  formatVendorNextActivity,
} from '@/lib/vendorActivityLogDisplay';
import type { UrnActivityLogItem } from '@/lib/urnActivityLog';

type VendorActivityTimelineProps = {
  logs: UrnActivityLogItem[];
  loading?: boolean;
  vendorRejectedProposal?: boolean;
  urnStatus?: number | null;
};

export default function VendorActivityTimeline({
  logs,
  loading = false,
  vendorRejectedProposal = false,
  urnStatus = null,
}: VendorActivityTimelineProps) {
  const latest = logs.length > 0 ? logs[logs.length - 1] : null;

  const currentActivity = loading
    ? 'Loading...'
    : formatVendorActivityName(latest?.activity, { vendorRejectedProposal, urnStatus });

  const nextActivity = loading
    ? 'Loading...'
    : formatVendorNextActivity(latest?.next_activity, {
        vendorRejectedProposal,
        currentActivity: latest?.activity,
        urnStatus,
      });

  const currentAssignee = loading ? 'Loading...' : latest?.responsibility || '—';
  const nextAssignee = loading ? 'Loading...' : latest?.next_responsibility || '—';

  return (
    <DataTable>
      <DataTableToolbar>
        <DataTableToolbarTitle
          title="Activity log"
          description="Recent workflow events and assignments"
        />
      </DataTableToolbar>
      <DataTableScroll>
        <DataTableElement>
          <DataTableHeader sticky>
            <DataTableHeaderRow tinted>
              <DataTableHead>Activity</DataTableHead>
              <DataTableHead>Status</DataTableHead>
              <DataTableHead>Assignee</DataTableHead>
            </DataTableHeaderRow>
          </DataTableHeader>
          <DataTableBody>
            <DataTableRow interactive>
              <DataTableCell>{currentActivity}</DataTableCell>
              <DataTableCell>
                <StatusPill tone="success">Done</StatusPill>
              </DataTableCell>
              <DataTableCell variant="muted">{currentAssignee}</DataTableCell>
            </DataTableRow>
            <DataTableRow interactive>
              <DataTableCell>{nextActivity}</DataTableCell>
              <DataTableCell>
                <StatusPill tone="pending">Pending</StatusPill>
              </DataTableCell>
              <DataTableCell variant="muted">{nextAssignee}</DataTableCell>
            </DataTableRow>
          </DataTableBody>
        </DataTableElement>
      </DataTableScroll>
    </DataTable>
  );
}
