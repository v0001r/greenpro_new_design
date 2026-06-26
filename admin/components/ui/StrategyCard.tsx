"use client";

import * as React from "react";
import { FiEdit2, FiEye, FiTrash2 } from "react-icons/fi";
import { Switch } from "@/components/ui/Switch";

type StrategyCardProps = {
  title: string;
  /** Optional summary line (e.g. products/vendors/status) — rendered without changing card layout structure */
  statsLine?: string;
  parametersLabel?: string;
  parametersText: string;
  imageUrl?: string | null;
  active?: boolean;
  onActiveChange?: (next: boolean) => void;
  onEdit?: () => void;
  onView?: () => void;
  onDelete?: () => void;
  showEdit?: boolean;
  showView?: boolean;
  showDelete?: boolean;
  showActiveToggle?: boolean;
  variant?: "default" | "cta";
  ctaTitle?: string;
  ctaDescription?: string;
  ctaButtonText?: string;
  onCtaClick?: () => void;
};

export default function StrategyCard({
  title,
  statsLine,
  parametersLabel = "Parameters",
  parametersText,
  imageUrl = null,
  active = true,
  onActiveChange,
  onEdit,
  onView,
  onDelete,
  showEdit = true,
  showView = true,
  showDelete = true,
  showActiveToggle = true,
  variant = "default",
  ctaTitle = "Create your own strategy",
  ctaDescription = "Select a set of parameters that matches your goals.",
  ctaButtonText = "Create Strategy",
  onCtaClick,
}: StrategyCardProps) {
  const canEdit = showEdit && !!onEdit;
  const canView = showView && !!onView;
  const canDelete = showDelete && !!onDelete;
  const resolvedImageUrl = React.useMemo(() => {
    if (imageUrl) return imageUrl;
    // Fallback to bundled public images so every card has a visual.
    // Alternate deterministically based on title to avoid a uniform grid.
    const t = (title ?? "").trim();
    const sum = Array.from(t).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return sum % 2 === 0 ? "/category.jpg" : "/category2.jpg";
  }, [imageUrl, title]);
  const twoLineClampStyle = React.useMemo(
    () =>
      ({
        display: "-webkit-box",
        WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
      }) as React.CSSProperties,
    []
  );

  if (variant === "cta") {
    return (
      <div className="flex h-[355px] w-full flex-col rounded-xl border border-[#ffd4c8] bg-[#ffe6df] p-5 text-left shadow-sm">
        <button
          type="button"
          onClick={onCtaClick}
          className="mt-auto inline-flex h-9 cursor-pointer items-center rounded-md bg-[#f06a55] px-4 text-[12px] font-semibold text-white shadow-sm hover:bg-[#ea604b]"
        >
          {ctaButtonText}
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-[355px] w-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white text-left shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="relative h-[225px] w-full bg-gray-100 dark:bg-gray-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedImageUrl}
          alt=""
          className="h-full w-full object-cover object-center"
        />
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="min-w-0 text-[13px] font-semibold text-gray-900 dark:text-gray-100">
          <span className="block truncate">{title}</span>
        </h3>

        {statsLine ? (
          <div className="mt-1 text-[11px] leading-snug text-gray-600 dark:text-gray-400">
            {statsLine}
          </div>
        ) : null}

        <div className="mt-0.25 text-[11px] leading-5 text-gray-500 dark:text-gray-400">
          <span style={twoLineClampStyle}>{parametersText}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            {showActiveToggle ? (
              <div className="flex items-center gap-2">
                <Switch
                  size="sm"
                  checked={active}
                  className="cursor-pointer"
                  onClick={() => onActiveChange?.(!active)}
                />
              </div>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              {canView ? (
                <button
                  type="button"
                  onClick={onView}
                  className="shrink-0 cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                  aria-label="View"
                >
                  <FiEye size={16} />
                </button>
              ) : null}
              {canEdit ? (
                <button
                  type="button"
                  onClick={onEdit}
                  className="shrink-0 cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                  aria-label="Edit"
                >
                  <FiEdit2 size={16} />
                </button>
              ) : null}
              {canDelete ? (
                <button
                  type="button"
                  onClick={onDelete}
                  className="shrink-0 cursor-pointer rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                  aria-label="Delete"
                >
                  <FiTrash2 size={16} />
                </button>
              ) : null}
            </div>
        </div>
      </div>
    </div>
  );
}

