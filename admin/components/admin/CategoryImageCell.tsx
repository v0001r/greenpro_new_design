"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { getCategoryInitials } from "@/lib/categoryInitials";
import { getListImageTone } from "@/lib/listImageCellTones";
import { publicPath } from "@/lib/publicPath";

const GREENPRO_FALLBACK_IMAGE = publicPath("/logo.png");

export { toneIndexFromName } from "@/lib/listImageCellTones";

interface CategoryImageCellProps {
  name: string;
  imageUrl?: string | null;
  /** Use when display letters differ from category initials (e.g. manufacturer code). */
  initialsOverride?: string;
  size?: "sm" | "md";
  className?: string;
}

export function CategoryImageCell({
  name,
  imageUrl,
  initialsOverride,
  size = "sm",
  className,
}: CategoryImageCellProps) {
  const [broken, setBroken] = useState(false);
  const initials = (initialsOverride?.trim() || getCategoryInitials(name)).trim();
  const showPhoto = Boolean(imageUrl) && !broken;
  const tone = getListImageTone(name);
  const isMd = size === "md";

  const boxClass = cn(
    "flex shrink-0 items-center justify-center overflow-hidden",
    isMd ? "h-10 w-10 rounded-lg" : "h-8 w-8 rounded-[10px]",
    className
  );

  if (showPhoto && imageUrl) {
    return (
      <div
        className={cn(
          boxClass,
          "bg-[#E5E5EA]",
          isMd && "border border-black/[0.06] dark:border-gray-700"
        )}
      >
        <img
          src={imageUrl}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      </div>
    );
  }

  if (initials) {
    return (
      <div
        className={boxClass}
        style={{ backgroundColor: tone.bg, color: tone.text }}
        title={name}
      >
        <span
          className={cn(
            "font-medium tracking-tight",
            isMd ? "text-xs" : "text-[11px]"
          )}
        >
          {initials}
        </span>
      </div>
    );
  }

  return (
    <div className={cn(boxClass, "bg-[#DCFCE7]")} title={name}>
      <img src={GREENPRO_FALLBACK_IMAGE} alt="GreenPro" className="h-6 w-6 object-contain" />
    </div>
  );
}
