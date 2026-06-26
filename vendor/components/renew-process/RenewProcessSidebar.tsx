'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { urnDetailsTheme, urnTabReviewStyles, type UrnTabReviewVisual } from '@/components/urn-details/urnDetailsTheme';
import type { RenewProcessTab } from './renewProcessTabs';
import { scrollUrnDetailsPageToTop } from '@/components/urn-details/scrollUrnDetailsPageToTop';

export type RenewSidebarTabMeta = RenewProcessTab & {
  href: string;
  reviewVisual: UrnTabReviewVisual;
  disabled?: boolean;
  lockReason?: string | null;
};

export default function RenewProcessSidebar({
  tabs,
  activeTab,
}: {
  tabs: RenewSidebarTabMeta[];
  activeTab: string;
}) {
  const router = useRouter();

  return (
    <aside className={urnDetailsTheme.sidebarAside}>
      <div
        className={cn(
          urnDetailsTheme.panel,
          'space-y-1 p-3',
          urnDetailsTheme.sidebarInnerScroll
        )}
      >
        <p className={urnDetailsTheme.sectionLabel}>Sections</p>
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const st = urnTabReviewStyles[tab.reviewVisual];
          const Icon = tab.icon;

          if (tab.disabled) {
            return (
              <span
                key={tab.id}
                title={tab.lockReason ?? undefined}
                className={cn(
                  'flex w-full cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-gray-400 opacity-45',
                  urnDetailsTheme.sidebarTab
                )}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                  <Icon className="h-4 w-4 text-gray-400" />
                </span>
                <span className="flex-1 truncate text-left">{tab.label}</span>
                <span className="h-2 w-2 shrink-0 rounded-full bg-gray-200" aria-hidden />
              </span>
            );
          }

          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch
              scroll={false}
              onMouseEnter={() => router.prefetch(tab.href)}
              onFocus={() => router.prefetch(tab.href)}
              onClick={() => scrollUrnDetailsPageToTop()}
              className={cn(
                'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 transition-all duration-300',
                urnDetailsTheme.sidebarTab,
                active
                  ? 'bg-[#15803d] text-white shadow-md'
                  : 'text-gray-700 hover:translate-x-0.5 hover:bg-[#15803d]/5 hover:text-gray-900'
              )}
            >
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                  active ? 'bg-white/20' : 'bg-gray-100 group-hover:bg-[#15803d]/10'
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-white' : 'text-[#15803d]')} />
              </span>
              <span className="flex-1 truncate text-left">{tab.label}</span>
              {tab.reviewVisual === 'approved' && !active ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803d]" aria-hidden />
              ) : (
                <span
                  className={cn('h-2 w-2 shrink-0 rounded-full', active ? 'bg-white' : st.dot)}
                  aria-hidden
                />
              )}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
