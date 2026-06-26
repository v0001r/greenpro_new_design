"use client";

import { FiBell } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { isUnread } from "@/lib/notifications";

export type NotificationRowProps = {
  name: string;
  role: string;
  title: string;
  message: string;
  time: string;
  seen: 0 | 1;
  onClick?: () => void;
};

export function NotificationRow({
  name,
  role,
  title,
  message,
  time,
  seen,
  onClick,
}: NotificationRowProps) {
  const displayTitle = `${title} by ${name} (${role})`;
  const unread = isUnread({ seen });

  const className = cn(
    "flex w-full items-start gap-4 border-b border-gray-200 py-4 text-left transition-colors last:border-b-0 dark:border-gray-700",
    onClick && "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50",
    unread && "bg-emerald-50/40 dark:bg-emerald-950/20",
  );

  const content = (
    <>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700">
        <FiBell size={18} className="text-gray-600 dark:text-gray-300" />
        {unread ? (
          <span
            className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-[#28a745] ring-2 ring-white dark:ring-gray-900"
            aria-hidden
          />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-green-800 dark:text-emerald-400",
            unread ? "font-bold" : "font-semibold",
          )}
        >
          {displayTitle}
        </p>
        <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-300">{message}</p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-500">{time}</p>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className} role="listitem">
        {content}
      </button>
    );
  }

  return (
    <div className={className} role="listitem">
      {content}
    </div>
  );
}
