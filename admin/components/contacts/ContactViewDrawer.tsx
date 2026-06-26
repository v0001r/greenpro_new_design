"use client";

import * as React from "react";
import { FiX } from "react-icons/fi";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import type { ContactRow } from "@/components/contacts/ContactsTable";

type ContactViewDrawerProps = {
  open: boolean;
  contact: ContactRow | null;
  loading?: boolean;
  onClose: () => void;
};

const labelClassName =
  "block text-sm font-medium text-gray-700 dark:text-gray-300";
const valueClassName =
  "min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100 flex items-center";
const messageValueClassName =
  "min-h-[120px] w-full whitespace-pre-wrap rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-relaxed text-gray-900 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-100";

export function ContactViewDrawer({ open, contact, onClose }: ContactViewDrawerProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  return (
    <div
      className={cn("fixed inset-0 z-50", open ? "pointer-events-auto" : "pointer-events-none")}
      aria-hidden={!open}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/50 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0"
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "absolute right-0 top-0 flex h-full w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:max-w-[480px] sm:w-[min(100%,480px)]",
          open ? "translate-x-0" : "translate-x-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="View contact"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Contact details
          </h2>
          <Button variant="icon" aria-label="Close" onClick={onClose}>
            <FiX size={18} />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {contact == null ? (
            <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-300">
              No contact selected.
            </p>
          ) : null}
          <div className="space-y-3">
            <div className="space-y-1">
              <label className={labelClassName}>Name</label>
              <div className={valueClassName}>{contact?.name ?? "—"}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Email</label>
              <div className={cn(valueClassName, "break-all")}>{contact?.email ?? "—"}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Phone</label>
              <div className={valueClassName}>{contact?.phone ?? "—"}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClassName}>Message</label>
              <div className={messageValueClassName}>
                {contact?.message?.trim() ? contact.message : "—"}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}
