import { describe, expect, it } from 'vitest';
import {
  formatEcdNumericDisplay,
  isValidEcdNumericInput,
  parseEcdNumericInput,
  parseOptionalEcdNumericInput,
  sanitizeEcdNumericInput,
} from './ecdNumericInput';

describe('ecdNumericInput', () => {
  it('parses decimal strings without octal quirks', () => {
    expect(parseEcdNumericInput('10')).toBe(10);
    expect(parseEcdNumericInput('010')).toBe(10);
    expect(parseEcdNumericInput('09')).toBe(9);
    expect(parseEcdNumericInput('08')).toBe(8);
    expect(parseEcdNumericInput('1.5')).toBe(1.5);
    expect(parseEcdNumericInput('')).toBe(0);
  });

  it('parseOptionalEcdNumericInput returns undefined for empty and preserves explicit zero', () => {
    expect(parseOptionalEcdNumericInput('')).toBeUndefined();
    expect(parseOptionalEcdNumericInput('  ')).toBeUndefined();
    expect(parseOptionalEcdNumericInput('.')).toBeUndefined();
    expect(parseOptionalEcdNumericInput('0')).toBe(0);
    expect(parseOptionalEcdNumericInput('0.0')).toBe(0);
    expect(parseOptionalEcdNumericInput('12')).toBe(12);
  });

  it('sanitizes non-numeric characters', () => {
    expect(sanitizeEcdNumericInput('1,234.5')).toBe('1234.5');
    expect(sanitizeEcdNumericInput('abc12.3x')).toBe('12.3');
    expect(sanitizeEcdNumericInput('12.')).toBe('12.');
  });

  it('rejects leading zeros while typing', () => {
    expect(sanitizeEcdNumericInput('00')).toBe('0');
    expect(sanitizeEcdNumericInput('01')).toBe('1');
    expect(sanitizeEcdNumericInput('0010')).toBe('10');
    expect(isValidEcdNumericInput('00')).toBe(true);
    expect(isValidEcdNumericInput('01')).toBe(true);
    expect(parseEcdNumericInput('00')).toBe(0);
    expect(parseEcdNumericInput('01')).toBe(1);
  });

  it('limits decimal precision to 2 places', () => {
    expect(sanitizeEcdNumericInput('10.2567')).toBe('10.25');
    expect(sanitizeEcdNumericInput('5.1234')).toBe('5.12');
    expect(sanitizeEcdNumericInput('10.25')).toBe('10.25');
    expect(sanitizeEcdNumericInput('5.50')).toBe('5.50');
    expect(isValidEcdNumericInput('10.2567')).toBe(true);
    expect(isValidEcdNumericInput('10.25')).toBe(true);
    expect(parseEcdNumericInput('10.2567')).toBe(10.25);
  });

  it('parseOptionalEcdNumericInput accepts decimals', () => {
    expect(parseOptionalEcdNumericInput('12.5')).toBe(12.5);
    expect(parseOptionalEcdNumericInput('12.')).toBe(12);
  });

  it('formats display to max 2 decimal places', () => {
    expect(formatEcdNumericDisplay(10)).toBe('10');
    expect(formatEcdNumericDisplay(0)).toBe('0');
    expect(formatEcdNumericDisplay(10.25)).toBe('10.25');
    expect(formatEcdNumericDisplay(5.5)).toBe('5.50');
    expect(formatEcdNumericDisplay(10.2567)).toBe('10.26');
  });
});
