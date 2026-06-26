import * as React from "react";
import { PortalListToolbar, type PortalListToolbarProps } from "@/components/portal/portal-list-toolbar";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { PortalTableCard, PortalTableFooter, portalListSummary } from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";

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

  return (
    <div
      className={cn(
        "min-w-0 space-y-4 [font-family:Arial,Helvetica,sans-serif]",
        className
      )}
    >
      {beforeCard}
      <PortalTableCard>
        <PortalListToolbar
          breadcrumbLabel={breadcrumbLabel}
          title={title}
          subtitle={subtitle}
          search={search}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          {...toolbarProps}
        />
        {children}
        {showFooter ? (
          <PortalTableFooter summary={footerSummary}>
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
