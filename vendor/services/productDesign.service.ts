import api from '@/utils/api';

export const PRODUCT_DESIGN_MAX_ECO_VISION_FILES = 20;
export const PRODUCT_DESIGN_MAX_SUPPORTING_FILES = 20;

function fileListFromPayload(multi: File[] | undefined, single: File | null | undefined): File[] {
  if (multi && multi.length > 0) return multi;
  if (single) return [single];
  return [];
}

export interface MeasuresAndBenefitsItem {
  measuresImplemented: string;
  benefitsAchieved: string;
}

export interface ProductDesignSubmitDto {
  urnNo: string;
  /** API field name (Swagger: strategies). */
  strategies: string;
  productDesignStatus: number; // 0=Pending, 1=Completed
  measuresAndBenefits: MeasuresAndBenefitsItem[];
  ecoVisionFile?: File | null;
  supportingDesignFile?: File | null;
  ecoVisionFiles?: File[];
  supportingDesignFiles?: File[];
  existingEcoVisionDocumentIds?: number[];
  existingSupportingDocumentIds?: number[];
}

export const productDesignService = {
  submit: async (dto: ProductDesignSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    form.append('strategies', dto.strategies || '');
    form.append('productDesignStatus', String(dto.productDesignStatus ?? 0));
    form.append('measuresAndBenefits', JSON.stringify(dto.measuresAndBenefits || []));

    const evFiles = fileListFromPayload(dto.ecoVisionFiles, dto.ecoVisionFile ?? null).slice(
      0,
      PRODUCT_DESIGN_MAX_ECO_VISION_FILES
    );
    const supFiles = fileListFromPayload(
      dto.supportingDesignFiles,
      dto.supportingDesignFile ?? null
    ).slice(0, PRODUCT_DESIGN_MAX_SUPPORTING_FILES);

    const ecoIds = (dto.existingEcoVisionDocumentIds ?? []).filter((id) => Number.isFinite(id) && id > 0);
    const supIds = (dto.existingSupportingDocumentIds ?? []).filter((id) => Number.isFinite(id) && id > 0);
    if (ecoIds.length > 0) {
      form.append('existingEcoVisionDocumentIds', JSON.stringify(ecoIds));
    }
    if (supIds.length > 0) {
      form.append('existingSupportingDocumentIds', JSON.stringify(supIds));
    }

    if (evFiles.length > 0) {
      form.append('ecoVisionFilesCount', String(evFiles.length));
    }
    if (supFiles.length > 0) {
      form.append('supportingDesignFilesCount', String(supFiles.length));
    }

    evFiles.forEach((f) => form.append('ecoVisionFile', f, f.name));
    supFiles.forEach((f) => form.append('supportingDesignFile', f, f.name));

    return api.post('/product-design', form);
  },
};
