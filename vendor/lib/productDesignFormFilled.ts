import type { MeasuresAndBenefitsItem } from '@/services/productDesign.service';
import { anyMeasureBenefitRowFilled } from './formPartialFieldFilled';
import {
  FORM_AT_LEAST_ONE_FIELD_MESSAGE,
  normalizeVendorEmptyFormApiMessage,
} from './formAtLeastOneFieldMessage';
import {
  countProductDesignDocuments,
  isProductDesignEcoVisionDocument,
  isProductDesignSupportingDocument,
} from './productDesignDocuments';

export const PRODUCT_DESIGN_AT_LEAST_ONE_FIELD_MESSAGE = FORM_AT_LEAST_ONE_FIELD_MESSAGE;

/** Map long API empty-form messages to the short vendor copy; leave partial-row errors unchanged. */
export function normalizeProductDesignApiErrorMessage(message: unknown): string {
  const text = String(message ?? '').trim();
  if (!text) return 'Failed to save Product Design';
  if (/already submitted|edit before resubmitting|duplicate submission/i.test(text)) {
    return 'Save again after changing a field, or use Save & Next when data is unchanged to continue.';
  }
  return normalizeVendorEmptyFormApiMessage(text, text);
}

/** True when the vendor has entered at least one Product Design field in the current form. */
export function hasAnyProductDesignFormFieldFilled(input: {
  strategiesText: string;
  measuresAndBenefits: MeasuresAndBenefitsItem[];
  ecoVisionFiles: File[];
  supportingFiles: File[];
  /** Saved eco-vision / supporting files already on the URN (shown in document table). */
  hasExistingEcoVisionDoc?: boolean;
  hasExistingSupportingDoc?: boolean;
  /** Optional raw `product_design_documents` from URN — used when flags are not precomputed. */
  productDesignDocuments?: unknown;
}): boolean {
  const existingEco =
    input.hasExistingEcoVisionDoc ??
    countProductDesignDocuments(input.productDesignDocuments, 'eco_vision') > 0;
  const existingSupporting =
    input.hasExistingSupportingDoc ??
    countProductDesignDocuments(input.productDesignDocuments, 'supporting') > 0;

  if (existingEco || existingSupporting) return true;
  if (input.ecoVisionFiles.length > 0 || input.supportingFiles.length > 0) return true;
  if (String(input.strategiesText || '').trim()) return true;
  return anyMeasureBenefitRowFilled(input.measuresAndBenefits);
}

/** True when this URN already has saved Product Design content (used for no-op navigation). */
export function hasPersistedProductDesignData(input: {
  hasExistingEcoVisionDoc: boolean;
  hasExistingSupportingDoc: boolean;
  existingStrategies: string;
  existingMeasures: MeasuresAndBenefitsItem[];
  productDesignDocuments?: unknown;
}): boolean {
  const existingEco =
    input.hasExistingEcoVisionDoc ||
    countProductDesignDocuments(input.productDesignDocuments, 'eco_vision') > 0;
  const existingSupporting =
    input.hasExistingSupportingDoc ||
    countProductDesignDocuments(input.productDesignDocuments, 'supporting') > 0;

  return (
    existingEco ||
    existingSupporting ||
    String(input.existingStrategies || '').trim() !== '' ||
    (input.existingMeasures?.length ?? 0) > 0
  );
}

export {
  isProductDesignEcoVisionDocument,
  isProductDesignSupportingDocument,
};
