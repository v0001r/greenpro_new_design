'use client';

import { useEffect, useState, type ChangeEvent, type FocusEvent } from 'react';
import {
  formatEcdNumericDisplay,
  parseOptionalEcdNumericInput,
  sanitizeEcdNumericInput,
} from '@/lib/ecdNumericInput';

export type MpOptionalNumber = number | undefined;

type MpWmOptionalNumericInputProps = {
  value: MpOptionalNumber;
  onValueChange: (value: MpOptionalNumber) => void;
  className?: string;
  disabled?: boolean;
};

function formatOptionalDisplay(value: MpOptionalNumber): string {
  if (value === undefined || value === null) return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return formatEcdNumericDisplay(n);
}

function parseOptionalNonNegative(raw: string): MpOptionalNumber {
  const parsed = parseOptionalEcdNumericInput(raw);
  if (parsed === undefined) return undefined;
  return Math.max(0, parsed);
}

/** MP / WM table cell — keeps decimal text while typing; commits on blur. */
export default function MpWmOptionalNumericInput({
  value,
  onValueChange,
  className,
  disabled = false,
}: MpWmOptionalNumericInputProps) {
  const [text, setText] = useState(() => formatOptionalDisplay(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(formatOptionalDisplay(value));
    }
  }, [value, focused]);

  const commit = (raw: string) => {
    const sanitized = sanitizeEcdNumericInput(raw);
    const parsed = parseOptionalNonNegative(sanitized);
    setText(formatOptionalDisplay(parsed));
    onValueChange(parsed);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = sanitizeEcdNumericInput(e.target.value);
    setText(raw);
    if (raw === '' || raw === '.') {
      onValueChange(undefined);
      return;
    }
    const parsed = parseOptionalNonNegative(raw);
    if (parsed !== undefined) {
      onValueChange(parsed);
    }
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    commit(e.target.value);
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      disabled={disabled}
      value={text}
      onFocus={() => setFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.blur();
      }}
      className={className}
    />
  );
}
