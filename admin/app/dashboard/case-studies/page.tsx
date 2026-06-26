"use client";

import Link from "next/link";
import { FiHome } from "react-icons/fi";

export default function CaseStudiesPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-black/60 dark:text-white/60">
        <FiHome size={14} />
        <Link href="/dashboard" className="hover:text-[#28a745]">
          Home
        </Link>
        <span>/</span>
        <span className="font-medium text-black dark:text-white">Case Studies</span>
      </div>

      <div className="rounded-xl border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0b2f1d]">
        <h1 className="text-xl font-semibold text-black dark:text-white">Case Studies</h1>
        <p className="mt-2 text-sm text-black/70 dark:text-white/70">
          This section is ready. You can now implement case studies list, add, edit, and publish flows here.
        </p>
      </div>
    </div>
  );
}
