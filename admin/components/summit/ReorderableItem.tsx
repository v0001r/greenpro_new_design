"use client";

import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

type ReorderableItemProps = {
  children: ReactNode;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  disableUp?: boolean;
  disableDown?: boolean;
};

export function ReorderableItem({
  children,
  onMoveUp,
  onMoveDown,
  disableUp,
  disableDown,
}: ReorderableItemProps) {
  return (
    <div className="flex gap-2">
      <div className="flex shrink-0 flex-col items-center gap-0.5 pt-1">
        <button
          type="button"
          disabled={disableUp}
          onClick={onMoveUp}
          className="flex h-8 w-8 cursor-grab items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 disabled:opacity-30 dark:hover:bg-gray-800"
          aria-label="Move up"
          title="Move up"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            disabled={disableUp}
            onClick={onMoveUp}
            className="rounded px-1 text-[10px] text-gray-500 hover:bg-gray-100 disabled:opacity-30 dark:hover:bg-gray-800"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={disableDown}
            onClick={onMoveDown}
            className="rounded px-1 text-[10px] text-gray-500 hover:bg-gray-100 disabled:opacity-30 dark:hover:bg-gray-800"
          >
            ↓
          </button>
        </div>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function moveListItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list;
  }
  const next = [...list];
  const [item] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, item);
  return next;
}
