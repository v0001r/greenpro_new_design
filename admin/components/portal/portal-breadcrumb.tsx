import Link from "next/link";
import { FiHome } from "react-icons/fi";
import { cn } from "@/lib/cn";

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
        href="/dashboard"
        className="transition-colors hover:text-[#1C1C1E] dark:hover:text-gray-200"
      >
        <FiHome size={16} />
      </Link>
      <span>&gt;</span>
      <span className="font-medium text-[#1C1C1E] dark:text-gray-100">{label}</span>
    </nav>
  );
}
