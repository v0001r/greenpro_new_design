"use client";

import * as React from "react";
import * as ReactDOM from "react-dom";

type TablePickerProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (rows: number, cols: number) => void;
  onClearTable?: () => void;
  canClearTable?: boolean;
  /** Element used to position the popover (e.g. toolbar cell wrapping the table button). */
  anchorRef?: React.RefObject<HTMLElement | null>;
  maxRows?: number;
  maxCols?: number;
};

export default function TablePicker({
  open,
  onClose,
  onSelect,
  onClearTable,
  canClearTable = false,
  anchorRef,
  maxRows = 10,
  maxCols = 10,
}: TablePickerProps) {
  const popoverRef = React.useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = React.useState<{ top: number; left: number } | null>(null);
  const [hoveredRows, setHoveredRows] = React.useState(0);
  const [hoveredCols, setHoveredCols] = React.useState(0);
  const [visibleRows, setVisibleRows] = React.useState(Math.min(5, maxRows));
  const [visibleCols, setVisibleCols] = React.useState(Math.min(5, maxCols));

  const updatePosition = React.useCallback(() => {
    const anchor = anchorRef?.current;
    if (!anchor) {
      setPosition(null);
      return;
    }
    const rect = anchor.getBoundingClientRect();
    setPosition({ top: rect.bottom + 6, left: rect.left });
  }, [anchorRef]);

  React.useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open, updatePosition]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener("mousedown", onPointerDown, true);
    return () => document.removeEventListener("mousedown", onPointerDown, true);
  }, [open, onClose, anchorRef]);

  React.useEffect(() => {
    if (!open) {
      setPosition(null);
      setHoveredRows(0);
      setHoveredCols(0);
      setVisibleRows(Math.min(5, maxRows));
      setVisibleCols(Math.min(5, maxCols));
    }
  }, [open, maxCols, maxRows]);

  if (!open) return null;
  // Wait for measured anchor so portaled picker is not painted at (0,0) for one frame.
  if (anchorRef && position === null) return null;

  const label =
    hoveredRows > 0 && hoveredCols > 0
      ? `${hoveredRows} x ${hoveredCols}`
      : `${maxRows} x ${maxCols}`;

  const popover = (
    <div
      ref={popoverRef}
      className={`rounded-md border border-[#d1d5db] bg-white p-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.12)] ${
        anchorRef ? "fixed z-[10060]" : "absolute left-0 top-9 z-[80]"
      }`}
      style={
        anchorRef && position
          ? { top: position.top, left: position.left, maxWidth: "calc(100vw - 16px)" }
          : undefined
      }
    >
      <span className="absolute -top-1 left-2.5 h-2 w-2 rotate-45 border-l border-t border-[#d1d5db] bg-white" />
      <div
        className="grid gap-[1.5px] p-0.5"
        style={{ gridTemplateColumns: `repeat(${visibleCols}, 14px)` }}
        onMouseLeave={() => {
          setHoveredRows(0);
          setHoveredCols(0);
        }}
      >
        {Array.from({ length: visibleRows }).map((_, rowIdx) =>
          Array.from({ length: visibleCols }).map((__, colIdx) => {
            const active = rowIdx < hoveredRows && colIdx < hoveredCols;
            return (
              <button
                key={`${rowIdx}-${colIdx}`}
                type="button"
                className={`h-[14px] w-[14px] rounded-[1px] border transition-colors duration-100 ${
                  active
                    ? "border-[#4f8ff7] bg-[#4f8ff7]"
                    : "border-[#cfd8e3] bg-white hover:bg-[#eef4ff]"
                }`}
                onMouseEnter={() => {
                  const nextRows = rowIdx + 1;
                  const nextCols = colIdx + 1;
                  setHoveredRows(nextRows);
                  setHoveredCols(nextCols);
                  if (nextRows >= visibleRows && visibleRows < maxRows) {
                    setVisibleRows((prev) => Math.min(maxRows, prev + 1));
                  }
                  if (nextCols >= visibleCols && visibleCols < maxCols) {
                    setVisibleCols((prev) => Math.min(maxCols, prev + 1));
                  }
                }}
                onMouseDown={(event) => {
                  // Do not use the popover wrapper's preventDefault (removed): it can suppress the
                  // click sequence in some browsers so onClick never runs. Select on mousedown instead.
                  event.preventDefault();
                  event.stopPropagation();
                  onSelect(rowIdx + 1, colIdx + 1);
                  onClose();
                }}
                aria-label={`${rowIdx + 1} rows ${colIdx + 1} columns`}
              />
            );
          }),
        )}
      </div>
      <div className="mt-1 px-0.5 text-[11px] text-[#4b5563]">{label}</div>
      <button
        type="button"
        onClick={() => {
          if (!canClearTable || !onClearTable) return;
          onClearTable();
          onClose();
        }}
        disabled={!canClearTable}
        className={`mt-1 w-full rounded px-1.5 py-1 text-left text-[11px] font-medium transition-colors ${
          canClearTable
            ? "text-red-600 hover:bg-red-50"
            : "cursor-not-allowed text-gray-300"
        }`}
      >
        Clear Table
      </button>
    </div>
  );

  if (anchorRef) {
    return typeof document !== "undefined" ? ReactDOM.createPortal(popover, document.body) : null;
  }
  return popover;
}