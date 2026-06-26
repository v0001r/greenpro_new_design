"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

type SectionCardProps = {
  title: string;
  description: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  sharpEdges?: boolean;
  onSave?: () => void;
  children: ReactNode;
  actions?: ReactNode;
};

export function SectionCard({
  title,
  description,
  icon,
  defaultOpen = true,
  sharpEdges = false,
  onSave,
  children,
  actions,
}: SectionCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={cn(
        "overflow-visible border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900",
        sharpEdges ? "rounded-none" : "rounded-xl"
      )}
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-gray-200 bg-emerald-50/60 px-5 py-4 dark:border-gray-800 dark:bg-emerald-950/30">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          {icon ? (
            <span
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center bg-[#3d6b4f]/15 text-[#3d6b4f] dark:bg-emerald-500/20 dark:text-emerald-400",
                sharpEdges ? "rounded-none" : "rounded-lg"
              )}
            >
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
            <p className="truncate text-xs text-gray-500 dark:text-gray-400">{description}</p>
          </div>
        </button>
        <div className="flex items-center gap-2">
          {actions}
          {onSave ? (
            <Button variant="primary" size="sm" onClick={onSave} className="gap-1.5">
              <Save className="h-3.5 w-3.5" aria-hidden />
              Save
            </Button>
          ) : null}
          <Button
            variant="icon"
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Collapse section" : "Expand section"}
          >
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </Button>
        </div>
      </header>
      {open ? <div className="space-y-5 p-5">{children}</div> : null}
    </section>
  );
}

export function RequiredMark() {
  return (
    <span className="ml-1 text-red-500" aria-hidden="true">
      *
    </span>
  );
}

export function FieldLabel({
  children,
  required = false,
  className,
}: {
  children: ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300",
        className
      )}
    >
      {children}
      {required ? <RequiredMark /> : null}
    </label>
  );
}

export function FieldHelp({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{children}</p>;
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <p className="mt-1 text-sm font-medium text-red-600 dark:text-red-400" role="alert">
      {children}
    </p>
  );
}

export function EmptyHint({ label, sharpEdges = false }: { label: string; sharpEdges?: boolean }) {
  return (
    <div
      className={cn(
        "border border-dashed border-gray-200 bg-gray-50/80 p-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-400",
        sharpEdges ? "rounded-none" : "rounded-lg"
      )}
    >
      {label}
    </div>
  );
}
