'use client';

import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { BannerProgressRing } from '@/components/ds/banner-progress-ring';
import { PageBanner } from '@/components/ds/page-banner';
import { vendorRoute } from '@/lib/publicPath';
import type { StatusBreakdown } from '@/lib/vendorDashboardBatch';

export function DashboardPageBanner({
  vendorName,
  breakdown,
  progressPercent,
  activeStep,
  totalSteps,
}: {
  vendorName?: string;
  breakdown: StatusBreakdown;
  progressPercent: number;
  activeStep: number;
  totalSteps: number;
}) {
  const firstName = (vendorName?.trim().split(/\s+/)[0] || vendorName || 'there').trim();

  return (
    <PageBanner
      eyebrow="Operations overview"
      title={`Welcome back, ${firstName}`}
      subtitle={`You have ${breakdown.pending} products pending review and ${breakdown.inReview} in active certification across your URN batches.`}
      breadcrumb={['Home', 'Dashboard']}
      actions={
        <>
          <Link
            href={vendorRoute('/product-registration/single')}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#e8b84a] px-4 text-sm font-semibold text-[#3d2e0a] transition-colors hover:bg-[#f0c55c]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Register a product
          </Link>
          <Link
            href={vendorRoute('/eoi-list')}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/15"
          >
            View EOI list
            <ArrowRight className="h-4 w-4" />
          </Link>
        </>
      }
      aside={
        <div className="flex justify-center xl:justify-end">
          <BannerProgressRing
            percent={progressPercent}
            step={activeStep}
            total={totalSteps || 1}
          />
        </div>
      }
    />
  );
}
