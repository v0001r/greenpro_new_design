import Link from "next/link";
import { FiHome } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { vendorPath } from "@/lib/publicPath";

type PortalBreadcrumbProps = {
  label: string;
  className?: string;
};

export function PortalBreadcrumb({ label, className }: PortalBreadcrumbProps) {
  return (
    <nav
      className={cn("flex items-center gap-1.5 px-1 text-sm text-[#8E8E93]", className)}
      aria-label="Breadcrumb"
    >
      <Link
        href={vendorPath("/dashboard")}
        className="transition-colors hover:text-[#1C1C1E]"
      >
        <FiHome size={16} />
      </Link>
      <span>&gt;</span>
      <span className="font-medium text-[#1C1C1E]">{label}</span>
    </nav>
  );
}
