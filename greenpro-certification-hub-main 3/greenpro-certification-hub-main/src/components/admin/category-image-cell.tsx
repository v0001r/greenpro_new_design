import { useState } from "react";
import { cn } from "@/lib/utils";
import { getCategoryInitials } from "@/lib/category-initials";
import greenproLogo from "@/assets/greenpro-logo.png";

const avatarTones = [
  "bg-gradient-to-br from-teal-100 to-teal-200/90 text-teal-700",
  "bg-gradient-to-br from-orange-100 to-orange-200/90 text-orange-700",
  "bg-gradient-to-br from-slate-100 to-slate-200/90 text-slate-700",
  "bg-gradient-to-br from-lime-100 to-lime-200/90 text-lime-800",
  "bg-gradient-to-br from-blue-100 to-blue-200/90 text-blue-700",
  "bg-gradient-to-br from-pink-100 to-pink-200/90 text-pink-700",
  "bg-gradient-to-br from-violet-100 to-violet-200/90 text-violet-700",
  "bg-gradient-to-br from-amber-100 to-amber-200/90 text-amber-800",
];

interface CategoryImageCellProps {
  name: string;
  imageUrl?: string | null;
  toneIndex?: number;
  className?: string;
}

export function CategoryImageCell({
  name,
  imageUrl,
  toneIndex = 0,
  className,
}: CategoryImageCellProps) {
  const [broken, setBroken] = useState(false);
  const initials = getCategoryInitials(name);
  const showPhoto = Boolean(imageUrl) && !broken;

  const boxClass = cn(
    "flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#E5E5EA]",
    !showPhoto && avatarTones[toneIndex % avatarTones.length],
    className
  );

  if (showPhoto && imageUrl) {
    return (
      <div className={boxClass}>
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
      <div className={boxClass} title={name}>
        <span className="text-xs font-bold font-heading tracking-tight">{initials}</span>
      </div>
    );
  }

  return (
    <div className={cn(boxClass, "bg-[#DCFCE7]")} title={name}>
      <img src={greenproLogo.src} alt="GreenPro" className="h-6 w-6 object-contain" />
    </div>
  );
}
