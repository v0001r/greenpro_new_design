"use client";

import * as React from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { PortalActionCell, PortalRowActions } from "@/components/portal/portal-actions";
import { PortalTableEmptyRow } from "@/components/portal/portal-table-empty";
import {
  PortalTableCell,
  PortalTableHead,
  PortalTableIndexCell,
  PortalTableRow,
  PortalTableTh,
  PortalTableWrap,
} from "@/components/portal/portal-table";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/components/ui/Tooltip";

export type SortDirection = "asc" | "desc" | null;

export type DataTableColumn<T> = {
  header: React.ReactNode;
  accessor: keyof T;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
  /** Tailwind width classes e.g. "w-40" */
  widthClassName?: string;
  sortable?: boolean;
  /** Optional cell alignment */
  align?: "left" | "center" | "right";
  /** Optional class appended to this column's <td> */
  cellClassName?: string;
  /** Optional class appended to this column's <th> */
  headerClassName?: string;
};

export type DataTableAction<T> = {
  label: string;
  onClick: (row: T) => void;
  icon: React.ReactNode;
};

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T) => string | number;
  /** If provided, used for sorting UI state */
  sortColumn?: keyof T | null;
  sortDirection?: SortDirection;
  /** If provided, called when a sortable header is clicked */
  onSortChange?: (next: { column: keyof T | null; direction: SortDirection }) => void;
  actions?: DataTableAction<T>[];
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  emptyLabel?: string;
  /** Smaller header and cell text (e.g. Manage Standards) */
  size?: "default" | "sm";
  /** Optional class appended to every body cell */
  bodyCellClassName?: string;
  /** Optional class appended to every header cell */
  headerCellClassName?: string;
  /** Optional class appended to the outer container */
  containerClassName?: string;
  /** Optional override for Actions column width classes */
  actionsColumnClassName?: string;
};

function findAction<T>(actions: DataTableAction<T>[] | undefined, label: string) {
  return actions?.find((a) => a.label.toLowerCase() === label.toLowerCase());
}

function getCustomActions<T>(actions: DataTableAction<T>[] | undefined) {
  if (!actions?.length) return [];
  const standard = new Set(["view", "edit", "delete"]);
  return actions.filter((a) => !standard.has(a.label.toLowerCase()));
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  sortColumn = null,
  sortDirection = null,
  onSortChange,
  actions,
  onEdit,
  onDelete,
  emptyLabel = "No data available",
  size = "default",
  bodyCellClassName,
  headerCellClassName,
  containerClassName,
  actionsColumnClassName,
}: DataTableProps<T>) {
  const hasActions = !!actions?.length || !!onEdit || !!onDelete;
  const actionsColClass = actionsColumnClassName ?? "w-32";

  const viewAction = findAction(actions, "view");
  const editAction = findAction(actions, "edit");
  const deleteAction = findAction(actions, "delete");
  const customActions = getCustomActions(actions);

  const handleSort = (accessor: keyof T, sortable?: boolean) => {
    if (!sortable) return;
    if (!onSortChange) return;

    if (sortColumn === accessor) {
      if (sortDirection === "asc") {
        onSortChange({ column: accessor, direction: "desc" });
      } else if (sortDirection === "desc") {
        onSortChange({ column: null, direction: null });
      } else {
        onSortChange({ column: accessor, direction: "asc" });
      }
      return;
    }

    onSortChange({ column: accessor, direction: "asc" });
  };

  const SortChevron = ({ accessor }: { accessor: keyof T }) => (
    <span className="inline-flex shrink-0 text-[#8E8E93] dark:text-gray-400" aria-hidden>
      {sortColumn === accessor && sortDirection === "asc" ? (
        <FiChevronUp size={size === "sm" ? 14 : 16} />
      ) : (
        <FiChevronDown size={size === "sm" ? 14 : 16} />
      )}
    </span>
  );

  return (
    <PortalTableWrap className={containerClassName}>
      <PortalTableHead>
        {columns.map((column, idx) => {
          const isSortable = column.sortable && !!onSortChange;

          return (
            <PortalTableTh
              key={idx}
              align={column.align}
              className={cn(column.widthClassName, headerCellClassName, column.headerClassName)}
              onClick={isSortable ? () => handleSort(column.accessor, column.sortable) : undefined}
            >
              {isSortable ? (
                <span className="inline-flex items-center gap-1.5">
                  {column.header}
                  <SortChevron accessor={column.accessor} />
                </span>
              ) : (
                column.header
              )}
            </PortalTableTh>
          );
        })}
        {hasActions ? (
          <PortalTableTh align="center" className={actionsColClass}>
            Actions
          </PortalTableTh>
        ) : null}
      </PortalTableHead>

      <tbody>
        {data.length > 0 ? (
          data.map((row, rowIdx) => {
            const rowKey = getRowKey(row);
            const isIndexColumn = columns[0]?.accessor === "_sno";

            return (
              <PortalTableRow key={rowKey}>
                {columns.map((column, idx) => {
                  if (isIndexColumn && idx === 0 && column.accessor === "_sno") {
                    const sno = Number(row[column.accessor]);
                    return (
                      <PortalTableIndexCell
                        key={idx}
                        index={Number.isFinite(sno) ? sno - 1 : rowIdx}
                      />
                    );
                  }

                  return (
                    <PortalTableCell
                      key={idx}
                      align={column.align}
                      className={cn(bodyCellClassName, column.cellClassName)}
                    >
                      {column.render
                        ? column.render(row[column.accessor], row)
                        : String(row[column.accessor] ?? "")}
                    </PortalTableCell>
                  );
                })}
                {hasActions ? (
                  <PortalActionCell className={actionsColClass}>
                    <div className="flex items-center justify-center gap-1">
                      <PortalRowActions
                        showView={!!viewAction}
                        showEdit={!!editAction || !!onEdit}
                        showDelete={!!deleteAction || !!onDelete}
                        onView={
                          viewAction
                            ? () => viewAction.onClick(row)
                            : undefined
                        }
                        onEdit={
                          editAction
                            ? () => editAction.onClick(row)
                            : onEdit
                              ? () => onEdit(row)
                              : undefined
                        }
                        onDelete={
                          deleteAction
                            ? () => deleteAction.onClick(row)
                            : onDelete
                              ? () => onDelete(row)
                              : undefined
                        }
                      />
                      {customActions.map((action, idx) => (
                        <Tooltip key={idx} content={action.label} side="bottom">
                          <button
                            type="button"
                            aria-label={action.label}
                            onClick={() => action.onClick(row)}
                            className="icon-btn-interactive flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#E5E5EA]/80 text-[#007AFF] hover:bg-[#D1D1D6] dark:bg-gray-800 dark:text-blue-400 dark:hover:bg-gray-700 [&_svg]:h-[15px] [&_svg]:w-[15px]"
                          >
                            {action.icon}
                          </button>
                        </Tooltip>
                      ))}
                    </div>
                  </PortalActionCell>
                ) : null}
              </PortalTableRow>
            );
          })
        ) : (
          <PortalTableEmptyRow
            colSpan={columns.length + (hasActions ? 1 : 0)}
            message={emptyLabel}
          />
        )}
      </tbody>
    </PortalTableWrap>
  );
}
