'use client';

import { AlertCircle, CheckCircle, Clock, XCircle } from 'lucide-react';

export function formatProductStatusKey(status: unknown): string {
  const n = Number(status);
  switch (n) {
    case 1:
      return 'SUBMITTED';
    case 2:
      return 'CERTIFIED';
    case 3:
      return 'REJECTED';
    case 4:
      return 'EXPIRED';
    default:
      return 'PENDING';
  }
}

export function ProductStatusBadge({ status }: { status: string }) {
  const statusConfig = {
    PENDING: { color: 'bg-yellow-100 text-yellow-800', icon: Clock },
    SUBMITTED: { color: 'bg-blue-100 text-blue-800', icon: AlertCircle },
    CERTIFIED: { color: 'bg-green-600 text-white', icon: CheckCircle },
    REJECTED: { color: 'bg-red-100 text-red-800', icon: XCircle },
    EXPIRED: { color: 'bg-gray-100 text-gray-700', icon: Clock },
  };
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${config.color}`}
    >
      <Icon size={14} />
      {status}
    </span>
  );
}
