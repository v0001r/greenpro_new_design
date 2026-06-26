"use client";

import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

type TagInputProps = {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
};

export function TagInput({ value, onChange, placeholder, disabled = false, invalid = false }: TagInputProps) {
  const [input, setInput] = useState("");
  const items = value ?? [];

  const add = () => {
    const v = input.trim();
    if (v && !items.includes(v)) onChange([...items, v]);
    setInput("");
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && !input && items.length) {
      onChange(items.slice(0, -1));
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-1.5 rounded-md border bg-white p-1.5 focus-within:ring-2 dark:bg-gray-900",
        invalid
          ? "border-red-500 focus-within:ring-red-500/30 dark:border-red-500"
          : "border-gray-200 focus-within:ring-[#3d6b4f]/30 dark:border-gray-700",
        disabled && "pointer-events-none opacity-60"
      )}
    >
      {items.map((t) => (
        <span
          key={t}
          className="inline-flex items-center gap-1 rounded-md bg-[#3d6b4f]/10 px-2 py-0.5 text-xs font-medium text-[#3d6b4f] dark:bg-emerald-500/15 dark:text-emerald-400"
        >
          {t}
          <button
            type="button"
            onClick={() => onChange(items.filter((x) => x !== t))}
            className="hover:text-red-600"
            disabled={disabled}
            aria-label={`Remove ${t}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKey}
        onBlur={add}
        disabled={disabled}
        placeholder={items.length ? "" : placeholder || "Type and press Enter"}
        className="min-w-[120px] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none dark:text-gray-100"
      />
    </div>
  );
}
