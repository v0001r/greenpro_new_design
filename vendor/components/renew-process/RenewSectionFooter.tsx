'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';

type RenewSectionFooterProps = {
  onPrevious?: () => void;
  onPrimary: () => void;
  previousLabel?: string;
  primaryLabel?: string;
  primaryLoading?: boolean;
  primaryDisabled?: boolean;
  showPrevious?: boolean;
};

export default function RenewSectionFooter({
  onPrevious,
  onPrimary,
  previousLabel = 'Previous Section',
  primaryLabel = 'Save & Next Section',
  primaryLoading = false,
  primaryDisabled = false,
  showPrevious = true,
}: RenewSectionFooterProps) {
  return (
    <div
      className={`${urnDetailsTheme.contentCard} mt-6 flex flex-wrap items-center justify-between gap-3 border-black/[0.05] p-4`}
    >
      {showPrevious && onPrevious ? (
        <button
          type="button"
          onClick={onPrevious}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {previousLabel}
        </button>
      ) : (
        <span />
      )}
      <button
        type="button"
        disabled={primaryDisabled || primaryLoading}
        onClick={onPrimary}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#15803d] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {primaryLoading ? 'Saving...' : primaryLabel}
        {!primaryLoading && primaryLabel.includes('Next') ? <ArrowRight className="h-4 w-4" /> : null}
      </button>
    </div>
  );
}
