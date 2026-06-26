"use client";

import * as React from "react";
import { FiChevronRight } from "react-icons/fi";

type CategoryCardProps = {
  title: string;
  previewLabel?: string;
  previewText?: string;
  imageSrc?: string;
  imageAlt?: string;
  selected?: boolean;
  onClick?: () => void;
  rightIcon?: React.ReactNode;
};

export default function CategoryCard({
  title,
  previewLabel = "Intent",
  previewText,
  imageSrc,
  imageAlt = "",
  selected = false,
  onClick,
  rightIcon,
}: CategoryCardProps) {
  const normalizedRightIcon = React.useMemo(() => {
    if (!rightIcon) return <FiChevronRight size={16} />;
    if (React.isValidElement(rightIcon)) {
      return React.cloneElement(rightIcon as React.ReactElement<{ size?: number }>, { size: 16 });
    }
    return rightIcon;
  }, [rightIcon]);

  return (
    <button
      type="button"
      onClick={onClick}
      style={
        imageSrc
          ? {
              backgroundImage: `url(${imageSrc})`,
              backgroundSize: "contain",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }
          : undefined
      }
      className={`group relative min-h-[160px] w-full overflow-hidden rounded-xl border bg-white p-4 text-left shadow-sm transition-colors ${
        selected
          ? "border-[#3b82f6] ring-1 ring-[#3b82f6]/20 dark:border-[#3b82f6]"
          : "border-gray-200 dark:border-gray-800"
      }`}
    >
      {imageSrc ? (
        <>
          <span className="sr-only">{imageAlt}</span>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/25 to-black/10" />
        </>
      ) : null}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3
            className={`truncate text-[14px] font-semibold ${
              imageSrc ? "text-white" : "text-gray-900 dark:text-gray-100"
            }`}
          >
            {title}
          </h3>
          {previewText ? (
            <div
              className={`mt-2 text-[12px] leading-5 ${
                imageSrc ? "text-white/90" : "text-gray-600 dark:text-gray-300"
              }`}
            >
              <span
                className={`font-semibold ${
                  imageSrc ? "text-white" : "text-gray-700 dark:text-gray-200"
                }`}
              >
                {previewLabel}:
              </span>{" "}
              <span className="line-clamp-3">{previewText}</span>
            </div>
          ) : null}
        </div>

        <div
          className={`shrink-0 transition-colors ${
            imageSrc
              ? "text-white/80 group-hover:text-white"
              : "text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300"
          }`}
        >
          {normalizedRightIcon}
        </div>
      </div>
    </button>
  );
}

