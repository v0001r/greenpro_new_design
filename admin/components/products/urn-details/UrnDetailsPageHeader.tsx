"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { PortalBreadcrumbs } from "@/components/ds/portal-breadcrumbs";
import { StatusPill } from "@/components/portal-shell";
import { cn } from "@/lib/cn";
import { urnDetailsTheme } from "./urnDetailsTheme";

function statValueSizeClass(value: string): string {
  const len = value.length;
  if (len > 12) return "text-xs";
  if (len > 9) return "text-sm";
  return "text-base";
}

function DetailStat({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 px-4 py-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border-subtle bg-surface-muted text-primary">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <div className="min-w-0">
        <dt className={urnDetailsTheme.statLabel}>{label}</dt>
        <dd
          className={cn(
            "mt-0.5 font-semibold tabular-nums leading-tight text-foreground",
            statValueSizeClass(value)
          )}
        >
          {value}
        </dd>
        {sub ? <p className={urnDetailsTheme.statSub}>{sub}</p> : null}
      </div>
    </div>
  );
}

export type UrnDetailsHeaderStat = {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
};

export function UrnDetailsPageHeader({
  title = "Process Review",
  urn,
  subtitle,
  listBreadcrumbLabel,
  listBreadcrumbHref,
  statusLabel,
  statusTone = "pending",
  stats = [],
  onBack,
  actions,
}: {
  title?: string;
  urn?: string;
  subtitle?: string;
  listBreadcrumbLabel?: string;
  listBreadcrumbHref?: string;
  statusLabel?: string;
  statusTone?: "pending" | "success";
  stats?: UrnDetailsHeaderStat[];
  onBack?: () => void;
  actions?: ReactNode;
}) {
  const breadcrumbItems =
    listBreadcrumbLabel && urn
      ? ["Home", listBreadcrumbLabel, urn]
      : listBreadcrumbLabel
        ? ["Home", listBreadcrumbLabel]
        : undefined;

  return (
    <header className="mb-1 shrink-0 overflow-hidden rounded-lg border border-border-subtle bg-surface shadow-[var(--shadow-xs)]">
      <div className="border-b border-border-subtle px-4 py-3">
        {breadcrumbItems ? (
          <PortalBreadcrumbs items={breadcrumbItems} variant="dark" className="mb-2" />
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-2">
            {onBack ? (
              <button
                type="button"
                className={urnDetailsTheme.pageBackButton}
                onClick={onBack}
                aria-label={listBreadcrumbLabel ? `Back to ${listBreadcrumbLabel}` : "Back to list"}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : null}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className={urnDetailsTheme.pageTitle}>{title}</h1>
                {statusLabel ? (
                  <StatusPill tone={statusTone === "success" ? "success" : "pending"}>
                    {statusLabel}
                  </StatusPill>
                ) : null}
              </div>
              {subtitle ? (
                <p className={urnDetailsTheme.pageSubtitle}>{subtitle}</p>
              ) : urn ? (
                <p className={urnDetailsTheme.pageSubtitle}>
                  <span className="font-mono font-medium text-foreground">{urn}</span>
                </p>
              ) : null}
              {listBreadcrumbHref && listBreadcrumbLabel ? (
                <Link
                  href={listBreadcrumbHref}
                  className="text-xs font-medium text-primary hover:underline sm:hidden"
                >
                  ← {listBreadcrumbLabel}
                </Link>
              ) : null}
            </div>
          </div>

          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
      </div>

      {stats.length > 0 ? (
        <dl className="grid grid-cols-2 divide-border-subtle max-lg:divide-y lg:grid-cols-4 lg:divide-x">
          {stats.map((stat) => (
            <DetailStat key={stat.label} {...stat} />
          ))}
        </dl>
      ) : null}
    </header>
  );
}
