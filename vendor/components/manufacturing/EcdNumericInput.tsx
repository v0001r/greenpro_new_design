'use client';

import { useEffect, useState, type ChangeEvent, type FocusEvent } from 'react';
import { formatEcdNumericDisplay, parseEcdNumericInput, sanitizeEcdNumericInput } from '@/lib/ecdNumericInput';

type EcdNumericInputProps = {
  value: number;
  onValueChange: (value: number) => void;
  className?: string;
  id?: string;
};

/** Energy Consumption numeric cell — local text while typing; commits parsed number on blur. */
export default function EcdNumericInput({ value, onValueChange, className, id }: EcdNumericInputProps) {
  const [text, setText] = useState(() => formatEcdNumericDisplay(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(formatEcdNumericDisplay(value));
    }
  }, [value, focused]);

  const commit = (raw: string) => {
    const parsed = parseEcdNumericInput(raw);
    const display = formatEcdNumericDisplay(parsed);
    setText(display);
    onValueChange(parsed);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = sanitizeEcdNumericInput(e.target.value);
    setText(raw);
    onValueChange(parseEcdNumericInput(raw));
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    commit(e.target.value);
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      value={text}
      onFocus={() => setFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
}
