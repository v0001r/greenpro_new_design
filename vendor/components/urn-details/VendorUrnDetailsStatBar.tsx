'use client';

import type { LucideIcon } from 'lucide-react';

/** @deprecated Stats are rendered inside VendorUrnDetailsPageHeader. */
export type VendorUrnDetailsStatItem = {
  label: string;
  value: string;
  sub?: string;
  icon: LucideIcon;
  iconClassName?: string;
};

export default function VendorUrnDetailsStatBar({
  stats: _stats,
}: {
  stats: VendorUrnDetailsStatItem[];
}) {
  return null;
}
