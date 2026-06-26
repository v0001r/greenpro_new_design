import * as React from "react";
import { Download, Plus, Search } from "lucide-react";
import type { PageBannerStat } from "@/components/ds/page-banner";
import { PageBanner } from "@/components/ds/page-banner";
import { FilterToggleButton } from "@/components/ds/filter-panel";
import { PortalListToolbar, type PortalListToolbarProps } from "@/components/portal/portal-list-toolbar";
import { PortalPagination, portalListSummary } from "@/components/portal/portal-pagination";
import { PortalTableCard, PortalTableFooter } from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";
import { motion } from "@/lib/motion";

type PortalListPageProps = Omit<
  PortalListToolbarProps,
  "title" | "subtitle" | "search" | "onSearchChange" | "searchPlaceholder"
> & {
  breadcrumbLabel: string;
  title: string;
  subtitle?: string;
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchClassName?: string;
  bannerStats?: PageBannerStat[];
  filterPanel?: React.ReactNode;
  beforeCard?: React.ReactNode;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems: number;
  startIndex?: number;
  pageItemCount?: number;
  summary?: string;
  showFooter?: boolean;
  paginationDisabled?: boolean;
  className?: string;
  children: React.ReactNode;
};

export function PortalListPage({
  breadcrumbLabel,
  title,
  subtitle,
  search,
  onSearchChange,
  searchPlaceholder,
  searchClassName,
  bannerStats,
  filterPanel,
  beforeCard,
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  startIndex = 0,
  pageItemCount = 0,
  summary,
  showFooter = true,
  paginationDisabled = false,
  className,
  children,
  ...toolbarProps
}: PortalListPageProps) {
  const footerSummary =
    summary ?? portalListSummary(startIndex, pageItemCount, totalItems);
  const showBanner = Boolean(bannerStats?.length);

  return (
    <div className={cn("min-w-0 space-y-4", className)}>
      {showBanner ? (
        <PageBanner
          title={title}
          subtitle={subtitle}
          breadcrumb={breadcrumbLabel ? ["Home", breadcrumbLabel] : undefined}
          stats={bannerStats}
        />
      ) : null}
      {beforeCard}
      <PortalTableCard>
        <PortalListToolbar
          breadcrumbLabel={showBanner ? undefined : breadcrumbLabel}
          title={title}
          subtitle={showBanner ? undefined : subtitle}
          hidePageHeader={showBanner}
          search={search}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          searchClassName={searchClassName}
          {...toolbarProps}
        />
        {filterPanel}
        {children}
        {showFooter ? (
          <PortalTableFooter summary={footerSummary} page={currentPage}>
            <PortalPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              disabled={paginationDisabled}
            />
          </PortalTableFooter>
        ) : null}
      </PortalTableCard>
    </div>
  );
}
