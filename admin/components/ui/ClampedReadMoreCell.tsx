"use client";

import * as React from "react";

type ClampedReadMoreCellProps = {
  text: string;
  className?: string;
  textClassName?: string;
  lineClamp?: 1 | 2 | 3;
  onReadMore: () => void;
  emptyFallback?: React.ReactNode;
};

/** Two-line (or clamped) preview; Read more only when content is visually clipped in the cell. */
export function ClampedReadMoreCell({
  text,
  className,
  textClassName = "text-sm text-gray-700 dark:text-gray-200",
  lineClamp = 2,
  onReadMore,
  emptyFallback = <span className="text-gray-400 dark:text-gray-500">—</span>,
}: ClampedReadMoreCellProps) {
  const trimmed = String(text ?? "").trim();
  const textRef = React.useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = React.useState(false);

  const measure = React.useCallback(() => {
    const el = textRef.current;
    if (!el) return;
    setIsOverflowing(el.scrollHeight > el.clientHeight + 1);
  }, []);

  React.useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(measure);
    });

    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    window.addEventListener("resize", measure);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [trimmed, measure, lineClamp]);

  if (!trimmed) return <>{emptyFallback}</>;

  const clampClass =
    lineClamp === 1 ? "line-clamp-1" : lineClamp === 3 ? "line-clamp-3" : "line-clamp-2";

  return (
    <div className={className ?? "min-w-0"}>
      <div
        ref={textRef}
        className={`${clampClass} whitespace-pre-wrap break-words ${textClassName}`}
      >
        {trimmed}
      </div>
      {isOverflowing ? (
        <button
          type="button"
          className="mt-1 text-xs font-semibold text-[#15803D] hover:underline dark:text-emerald-400"
          onClick={onReadMore}
        >
          Read more
        </button>
      ) : null}
    </div>
  );
}
