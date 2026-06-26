"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { type UrnProcessTab } from "@/components/products/uncertified/urn-process-blocks";
import { urnDetailsTheme, urnTabReviewStyles, type UrnTabReviewVisual } from "./urnDetailsTheme";
import { scrollUrnDetailsPageToTop } from "./scrollUrnDetailsPageToTop";

export type UrnSidebarTabMeta = UrnProcessTab & {
  reviewVisual: UrnTabReviewVisual;
  workflowComplete?: boolean;
  disabled?: boolean;
};

function sectionProgressLabel(tabs: UrnSidebarTabMeta[]): string {
  const total = tabs.length;
  const done = tabs.filter((tab) => tab.reviewVisual === "approved").length;
  return `${done} of ${total} complete`;
}

export function UrnDetailsSidebar({
  tabs,
  activeTab,
  onSelect,
  navigationLocked = false,
}: {
  tabs: UrnSidebarTabMeta[];
  activeTab: string;
  onSelect: (value: string) => void;
  navigationLocked?: boolean;
}) {
  return (
    <aside
      className={cn(
        urnDetailsTheme.sidebarAside,
        navigationLocked && "pointer-events-none opacity-60"
      )}
      aria-busy={navigationLocked}
    >
      <nav
        className={cn(
          urnDetailsTheme.panel,
          "flex flex-col overflow-visible rounded-xl",
          urnDetailsTheme.sidebarInnerScroll
        )}
      >
        <div className="shrink-0 border-b border-border-subtle px-3 py-2.5">
          <p className={urnDetailsTheme.sectionLabel}>Sections</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{sectionProgressLabel(tabs)}</p>
        </div>
        <ul className="space-y-0.5 overflow-visible p-1.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.value;
            const isComplete = tab.reviewVisual === "approved";
            const st = urnTabReviewStyles[tab.reviewVisual];
            const Icon = tab.icon;
            const disabled = tab.disabled || navigationLocked;

            return (
              <li key={tab.value}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (disabled) return;
                    onSelect(tab.value);
                    scrollUrnDetailsPageToTop();
                  }}
                  className={cn(
                    "group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm leading-snug transition-all duration-200",
                    urnDetailsTheme.sidebarTab,
                    active
                      ? "bg-active font-medium text-active-foreground shadow-sm"
                      : "text-foreground hover:bg-surface-muted",
                    disabled && "cursor-not-allowed opacity-45 hover:bg-transparent"
                  )}
                >
                  {active ? (
                    <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-active-foreground transition-all duration-200" />
                  ) : null}
                  <span
                    className={cn(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-md transition-colors duration-200",
                      active
                        ? "bg-active-foreground/15 text-active-foreground"
                        : "bg-surface-muted text-muted-foreground group-hover:bg-active-muted group-hover:text-active"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{tab.label}</span>
                  {isComplete ? (
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-success text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        active ? "bg-active-foreground" : st.dot
                      )}
                      aria-hidden
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
