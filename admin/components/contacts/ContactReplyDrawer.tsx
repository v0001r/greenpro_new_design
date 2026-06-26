"use client";

import * as React from "react";
import { FiChevronDown, FiChevronRight, FiX } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export type ContactReplyTarget = {
  id: string;
  name: string;
  email: string;
  message: string;
};

export type ContactReplyHistoryItem = {
  id: string;
  text: string;
  atLabel?: string;
};

function AutoGrowTextarea({
  value,
  onChange,
  placeholder,
  disabled,
  maxHeightPx = 180,
}: {
  value: string;
  onChange?: (next: string) => void;
  placeholder?: string;
  disabled?: boolean;
  maxHeightPx?: number;
}) {
  const ref = React.useRef<HTMLTextAreaElement | null>(null);
  const lineHeightRef = React.useRef<number | null>(null);

  const syncHeight = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (lineHeightRef.current == null) {
      const cs = window.getComputedStyle(el);
      const lh = Number.parseFloat(cs.lineHeight || "");
      if (Number.isFinite(lh) && lh > 0) {
        lineHeightRef.current = lh;
      } else {
        const fs = Number.parseFloat(cs.fontSize || "14");
        lineHeightRef.current = Number.isFinite(fs) ? fs * 1.4 : 20;
      }
    }
    el.style.height = "0px";
    const next = Math.min(el.scrollHeight, maxHeightPx);
    el.style.height = `${next}px`;
    const oneLine = (lineHeightRef.current ?? 20) + 2;
    const isMultiLine = el.scrollHeight > oneLine;
    el.style.overflowY = isMultiLine ? "auto" : "hidden";
  }, [maxHeightPx]);

  React.useEffect(() => {
    syncHeight();
  }, [syncHeight, value]);

  return (
    <textarea
      ref={ref}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => onChange?.(e.target.value)}
      onInput={syncHeight}
      className={`invisible-scrollbar w-full resize-none rounded-lg border border-gray-300 p-3 text-sm outline-none transition-colors placeholder:text-gray-400 focus:border-[#28a745] focus:ring-1 focus:ring-[#28a745] dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-[#28a745] dark:focus:ring-[#28a745] ${
        disabled
          ? "cursor-not-allowed bg-gray-50 text-gray-900 dark:bg-gray-950/40"
          : "bg-white text-gray-900"
      }`}
      style={{
        minHeight: "120px",
        maxHeight: `${maxHeightPx}px`,
        scrollbarWidth: "none",
        msOverflowStyle: "none",
      }}
      rows={4}
    />
  );
}

export function ContactReplyDrawer({
  open,
  target,
  history,
  historyLoading,
  replyMessage,
  replyError,
  onChangeReplyMessage,
  onClose,
  onSend,
  sending,
}: {
  open: boolean;
  target: ContactReplyTarget | null;
  history?: ContactReplyHistoryItem[];
  historyLoading?: boolean;
  replyMessage: string;
  replyError?: string;
  onChangeReplyMessage: (next: string) => void;
  onClose: () => void;
  onSend: () => void;
  sending?: boolean;
}) {
  const threadEndRef = React.useRef<HTMLDivElement | null>(null);
  const adminThread = React.useMemo(() => history ?? [], [history]);
  const [optimistic, setOptimistic] = React.useState<ContactReplyHistoryItem[]>([]);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const all = React.useMemo(() => [...adminThread, ...optimistic], [adminThread, optimistic]);
  const ordered = React.useMemo(() => [...all].reverse(), [all]);
  const senderName = target?.name?.trim() || "You";

  React.useEffect(() => {
    if (!open) return;
    setOptimistic([]);
    setExpandedId(null);
  }, [open, target?.id]);

  React.useEffect(() => {
    if (!open) return;
    // Keep the latest message visible.
    threadEndRef.current?.scrollIntoView({ block: "start" });
  }, [open, ordered.length]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, sending]);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 cursor-pointer bg-black/50 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={() => {
          if (!sending) onClose();
        }}
      />

      <aside
        className={`absolute right-0 top-0 flex h-dvh max-h-dvh w-full flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-300 ease-in-out dark:border-gray-800 dark:bg-gray-900 sm:w-[560px] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Reply to contact"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-gray-800 dark:text-gray-200">
              Reply
            </h2>
          </div>
          <Button
            variant="icon"
            aria-label="Close"
            disabled={!!sending}
            onClick={() => {
              if (!sending) onClose();
            }}
          >
            <FiX size={18} />
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-4 pb-0 pt-0">
          {/* Exactly half/half split with divider (no boxes) */}
          <div
            aria-busy={!!sending}
            className={cn(
              "min-h-0 flex-1 overflow-hidden",
              sending && "pointer-events-none select-none opacity-[0.88]"
            )}
          >
            {/* Top half: conversation */}
            <div className="flex h-1/2 min-h-0 flex-col">
              <div className="px-1 py-2">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Conversation History
                </p>
              </div>

              <div className="invisible-scrollbar min-h-0 flex-1 overflow-y-auto px-1 pb-3">
                {historyLoading ? (
                  <div className="flex h-full items-center justify-center px-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Loading…</p>
                  </div>
                ) : ordered.length === 0 ? (
                  <div className="flex h-full items-center justify-center px-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      No previous conversation yet
                    </p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                    {ordered.map((m) => {
                      const exactMessage = m.text ?? "";
                      const isExpanded = expandedId === m.id;
                      return (
                        <div
                          key={m.id}
                          className="group flex cursor-pointer items-start gap-3 border-b border-gray-200 bg-white px-3 py-3 last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800/60"
                          onClick={() =>
                            setExpandedId((prev) => (prev === m.id ? null : m.id))
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setExpandedId((prev) => (prev === m.id ? null : m.id));
                            }
                          }}
                        >
                          <button
                            type="button"
                            onClick={(e) => e.preventDefault()}
                            className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gray-100"
                            aria-label={isExpanded ? "Collapse message" : "Expand message"}
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? <FiChevronDown size={18} /> : <FiChevronRight size={18} />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <p className="truncate text-[15px] font-semibold text-gray-900 dark:text-gray-100">
                                {senderName}
                              </p>
                              {m.atLabel ? (
                                <p className="shrink-0 whitespace-nowrap text-[13px] text-gray-500 dark:text-gray-400">
                                  {m.atLabel}
                                </p>
                              ) : null}
                            </div>
                            {isExpanded ? (
                              <p className="mt-0.5 whitespace-pre-wrap text-[15px] text-gray-600 dark:text-gray-300">
                                {exactMessage}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={threadEndRef} />
                  </div>
                )}
              </div>
            </div>

            {/* Divider */}
            <div className="h-px bg-gray-200 dark:bg-gray-800" />

            {/* Bottom half: reply form */}
            <div className="flex h-1/2 min-h-0 flex-col">
              <div className="px-1 py-2">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Reply <span className="text-red-500">*</span>
                </p>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-3 pr-2">
                <AutoGrowTextarea
                  value={replyMessage}
                  onChange={onChangeReplyMessage}
                  disabled={!!sending}
                  maxHeightPx={220}
                  placeholder="Type your reply message…"
                />
                {replyError ? (
                  <p className="mt-2 text-sm font-medium text-red-600 dark:text-red-400">
                    {replyError}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Fixed footer actions */}
          <div className="sticky bottom-0 z-10 -mx-4 border-t border-gray-100 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={!!sending}
                onClick={() => {
                  if (!sending) onClose();
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={!!sending}
                onClick={() => {
                  const txt = replyMessage.trim();
                  if (txt) {
                    setOptimistic((prev) => [
                      ...prev,
                      { id: `t-admin-${Date.now()}`, text: txt, atLabel: "Now" },
                    ]);
                  }
                  onSend();
                }}
              >
                {sending ? "Sending…" : "Send"}
              </Button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

