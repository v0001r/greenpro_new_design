'use client';

import { useEffect, useState } from 'react';
import {
  EmbeddedFilterPanel,
  FilterField,
  FilterGrid,
} from '@/components/ds/filter-panel';
import SingleSelectDropdown from '@/components/ui/SingleSelectDropdown';

export type TeamMembersDraftFilters = {
  pageSize: number;
};

type Props = {
  open: boolean;
  applied: TeamMembersDraftFilters;
  onClose: () => void;
  onApply: (filters: TeamMembersDraftFilters) => void;
  onClear: () => void;
};

export default function TeamMembersFilterPanel({
  open,
  applied,
  onClose,
  onApply,
  onClear,
}: Props) {
  const [draft, setDraft] = useState<TeamMembersDraftFilters>(applied);

  useEffect(() => {
    if (open) setDraft(applied);
  }, [open, applied]);

  return (
    <EmbeddedFilterPanel
      open={open}
      title="Filter team members"
      description="Adjust how many entries appear per page."
      onClear={() => {
        onClear();
        onClose();
      }}
      onCancel={onClose}
      onApply={() => {
        onApply(draft);
        onClose();
      }}
    >
      <FilterGrid className="sm:grid-cols-1 lg:grid-cols-2">
        <FilterField label="Show entries">
          <SingleSelectDropdown
            className="w-full min-w-0 [&>button]:h-9 [&>button]:rounded-md [&>button]:border-border [&>button]:bg-surface"
            size="sm"
            value={String(draft.pageSize)}
            onChange={(v) => setDraft({ pageSize: Number(v) })}
            options={[
              { value: '10', label: '10' },
              { value: '25', label: '25' },
              { value: '50', label: '50' },
              { value: '100', label: '100' },
            ]}
          />
        </FilterField>
      </FilterGrid>
    </EmbeddedFilterPanel>
  );
}
