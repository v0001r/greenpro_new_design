/**
 * Product Design tab — strategies, measures, supporting-doc checks (vendor URN).
 */

import {
  containsHtmlTags,
  containsScriptInjection,
} from './productDescriptionValidation';
import {
  filterProductDesignSupportingFiles,
  PRODUCT_DESIGN_SUPPORTING_DOC_USER_MESSAGE,
} from './productDesignSupportingDocumentUpload';

export const PRODUCT_DESIGN_STRATEGIES_MIN = 10;
export const PRODUCT_DESIGN_STRATEGIES_MAX = 1000;
export const PRODUCT_DESIGN_MEASURE_MIN = 3;
export const PRODUCT_DESIGN_MEASURE_MAX = 250;

const MEANINGFUL_CHAR = /[A-Za-z0-9]/;

export type ProductDesignMeasureRow = {
  measuresImplemented: string;
  benefitsAchieved: string;
};

function trimField(value: string): string {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .trim();
}

/** Collapse repeated spaces; preserve line breaks for strategies textarea. */
export function collapseProductDesignSpaces(value: string): string {
  return String(value ?? '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((line) => line.replace(/ {2,}/g, ' '))
    .join('\n');
}

export function hasOnlySpecialCharacters(value: string): boolean {
  const trimmed = trimField(value);
  if (!trimmed) return true;
  return !MEANINGFUL_CHAR.test(trimmed);
}

/** Live input: strip HTML/script, collapse extra spaces, enforce max length. */
export function sanitizeProductDesignStrategiesInput(raw: string): string {
  let value = String(raw ?? '').replace(/\r\n/g, '\n');
  value = value.replace(/<[^>]*>/g, '');
  if (containsScriptInjection(value)) {
    value = value
      .replace(/<script\b/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '');
  }
  value = collapseProductDesignSpaces(value);
  if (value.length > PRODUCT_DESIGN_STRATEGIES_MAX) {
    value = value.slice(0, PRODUCT_DESIGN_STRATEGIES_MAX);
  }
  return value;
}

export function normalizeProductDesignStrategiesForSubmit(raw: string): string {
  return trimField(collapseProductDesignSpaces(sanitizeProductDesignStrategiesInput(raw)));
}

export function getProductDesignStrategiesValidationError(raw: string): string | null {
  const sanitized = sanitizeProductDesignStrategiesInput(raw);
  const normalized = normalizeProductDesignStrategiesForSubmit(raw);

  if (!normalized) return 'Strategies field is required.';
  if (normalized.length < PRODUCT_DESIGN_STRATEGIES_MIN) {
    return `Strategies must be at least ${PRODUCT_DESIGN_STRATEGIES_MIN} characters.`;
  }
  if (normalized.length > PRODUCT_DESIGN_STRATEGIES_MAX) {
    return `Strategies must be ${PRODUCT_DESIGN_STRATEGIES_MAX} characters or less.`;
  }
  if (containsHtmlTags(sanitized) || containsHtmlTags(raw)) {
    return 'HTML tags are not allowed in Strategies.';
  }
  if (containsScriptInjection(sanitized) || containsScriptInjection(raw)) {
    return 'Script or unsafe content is not allowed in Strategies.';
  }
  if (hasOnlySpecialCharacters(normalized)) {
    return 'Strategies cannot contain only special characters.';
  }
  return null;
}

function measureFieldError(
  label: string,
  raw: string,
  normalized: string
): string | null {
  if (!normalized) return `${label} is required.`;
  if (normalized.length < PRODUCT_DESIGN_MEASURE_MIN) {
    return `${label} must be at least ${PRODUCT_DESIGN_MEASURE_MIN} characters.`;
  }
  if (normalized.length > PRODUCT_DESIGN_MEASURE_MAX) {
    return `${label} must be ${PRODUCT_DESIGN_MEASURE_MAX} characters or less.`;
  }
  if (containsHtmlTags(raw) || containsScriptInjection(raw)) {
    return `${label}: HTML or script content is not allowed.`;
  }
  if (hasOnlySpecialCharacters(normalized)) {
    return `${label} cannot contain only special characters.`;
  }
  return null;
}

export function normalizeProductDesignMeasuresForSubmit(
  rows: ProductDesignMeasureRow[]
): ProductDesignMeasureRow[] {
  const seen = new Set<string>();
  const normalized: ProductDesignMeasureRow[] = [];

  for (const row of rows || []) {
    const measuresImplemented = trimField(row?.measuresImplemented ?? '');
    const benefitsAchieved = trimField(row?.benefitsAchieved ?? '');
    if (!measuresImplemented && !benefitsAchieved) continue;

    const key = `${measuresImplemented.toLowerCase()}__${benefitsAchieved.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push({ measuresImplemented, benefitsAchieved });
  }

  return normalized;
}

export type ProductDesignRowFieldErrors = {
  measuresImplemented?: string;
  benefitsAchieved?: string;
};

export type ProductDesignMeasuresLiveValidation = {
  rowErrors: ProductDesignRowFieldErrors[];
  tableError: string | null;
};

export function getProductDesignMeasuresLiveValidation(
  rows: ProductDesignMeasureRow[]
): ProductDesignMeasuresLiveValidation {
  const list = rows ?? [];
  const rowErrors: ProductDesignRowFieldErrors[] = list.map(() => ({}));
  let completeRowCount = 0;
  const keyToIndices = new Map<string, number[]>();

  for (let i = 0; i < list.length; i++) {
    const measuresRaw = String(list[i]?.measuresImplemented ?? '');
    const benefitsRaw = String(list[i]?.benefitsAchieved ?? '');
    const measures = trimField(measuresRaw);
    const benefits = trimField(benefitsRaw);

    const hasMeasures = Boolean(measures);
    const hasBenefits = Boolean(benefits);

    if (!hasMeasures && !hasBenefits) continue;

    if (!hasMeasures) {
      rowErrors[i].measuresImplemented = 'Measures Implemented is required.';
    } else {
      const err = measureFieldError('Measures Implemented', measuresRaw, measures);
      if (err) rowErrors[i].measuresImplemented = err;
    }

    if (!hasBenefits) {
      rowErrors[i].benefitsAchieved = 'Benefits Achieved is required.';
    } else {
      const err = measureFieldError('Benefits Achieved', benefitsRaw, benefits);
      if (err) rowErrors[i].benefitsAchieved = err;
    }

    if (hasMeasures && hasBenefits) {
      completeRowCount += 1;
      const key = `${measures.toLowerCase()}__${benefits.toLowerCase()}`;
      const indices = keyToIndices.get(key) ?? [];
      indices.push(i);
      keyToIndices.set(key, indices);
    }
  }

  for (const indices of keyToIndices.values()) {
    if (indices.length < 2) continue;
    const duplicateMsg = 'Duplicate row.';
    for (const idx of indices) {
      if (!rowErrors[idx].measuresImplemented) rowErrors[idx].measuresImplemented = duplicateMsg;
      if (!rowErrors[idx].benefitsAchieved) rowErrors[idx].benefitsAchieved = duplicateMsg;
    }
  }

  const hasPartialOrComplete = list.some((row) => {
    const m = trimField(row?.measuresImplemented ?? '');
    const b = trimField(row?.benefitsAchieved ?? '');
    return Boolean(m || b);
  });

  let tableError: string | null = null;
  if (completeRowCount === 0 && hasPartialOrComplete) {
    tableError =
      'Complete both columns in at least one row (3–250 characters each, no duplicates).';
  }

  return { rowErrors, tableError };
}

export function getProductDesignMeasuresValidationError(
  rows: ProductDesignMeasureRow[]
): string | null {
  const live = getProductDesignMeasuresLiveValidation(rows);
  for (let i = 0; i < live.rowErrors.length; i++) {
    const row = live.rowErrors[i];
    if (row.measuresImplemented) return `Row ${i + 1}: ${row.measuresImplemented}`;
    if (row.benefitsAchieved) return `Row ${i + 1}: ${row.benefitsAchieved}`;
  }
  if (live.tableError) return live.tableError;

  const hasComplete = rows.some((row) => {
    const m = trimField(row?.measuresImplemented ?? '');
    const b = trimField(row?.benefitsAchieved ?? '');
    return Boolean(m && b);
  });
  if (!hasComplete) {
    return 'Add at least one complete row in Measures Implemented And Their Benefits.';
  }
  return null;
}

/** Live strategies error (same rules as submit). Pass `showWhenEmpty` after the field is focused. */
export function getProductDesignStrategiesLiveError(
  raw: string,
  showWhenEmpty = true
): string | null {
  if (!showWhenEmpty && !trimField(raw)) return null;
  return getProductDesignStrategiesValidationError(raw);
}

export function getProductDesignSupportingFilesValidationError(
  files: File[]
): string | null {
  const { rejected } = filterProductDesignSupportingFiles(files);
  if (rejected.length > 0) return PRODUCT_DESIGN_SUPPORTING_DOC_USER_MESSAGE;
  return null;
}

export type ProductDesignFormValidationInput = {
  strategiesText: string;
  measuresAndBenefits: ProductDesignMeasureRow[];
  supportingFiles: File[];
};

/** Validates strategies only when the vendor entered non-empty text (partial save friendly). */
export function getProductDesignStrategiesValidationErrorOnSubmit(
  raw: string,
): string | null {
  if (!normalizeProductDesignStrategiesForSubmit(raw)) {
    return null;
  }
  return getProductDesignStrategiesValidationError(raw);
}

/** First user-facing error, or null when valid (strategies required when validating full form). */
export function validateProductDesignForm(
  input: ProductDesignFormValidationInput
): string | null {
  return (
    getProductDesignStrategiesValidationError(input.strategiesText) ??
    getProductDesignMeasuresValidationError(input.measuresAndBenefits) ??
    getProductDesignSupportingFilesValidationError(input.supportingFiles)
  );
}

/** Save/submit validation without static field hints; empty strategies allowed if other fields filled. */
export function validateProductDesignFormOnSubmit(
  input: ProductDesignFormValidationInput,
): string | null {
  return (
    getProductDesignStrategiesValidationErrorOnSubmit(input.strategiesText) ??
    getProductDesignMeasuresValidationError(input.measuresAndBenefits) ??
    getProductDesignSupportingFilesValidationError(input.supportingFiles)
  );
}
