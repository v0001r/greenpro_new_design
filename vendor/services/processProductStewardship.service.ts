import api from '@/utils/api';

function fileListFromPayload(multi: File[] | undefined, single: File | null | undefined): File[] {
  if (multi && multi.length > 0) return multi;
  if (single) return [single];
  return [];
}

export interface ProgrammeDetail {
  programmeDetails: string;
  numberOfPrograms: string;
}

export interface ProcessProductStewardshipSubmitDto {
  urnNo: string;
  programmeDetails?: ProgrammeDetail[];
  qualityManagementDetails?: string;
  eprImplementedDetails?: string;
  eprGreenPackagingDetails?: string;
  productStewardshipStatus?: number; // 0=Pending, 1=Completed
  seaSupportingDocumentsFileName?: string;
  seaSupportingDocumentsFile?: File | null;
  seaSupportingDocumentsFiles?: File[];
  qmSupportingDocumentsFileName?: string;
  qmSupportingDocumentsFile?: File | null;
  qmSupportingDocumentsFiles?: File[];
  eprSupportingDocumentsFileName?: string;
  eprSupportingDocumentsFile?: File | null;
  eprSupportingDocumentsFiles?: File[];
}

export const processProductStewardshipService = {
  /**
   * Create process product stewardship data (text + file uploads)
   * API endpoint: POST /process-product-stewardship
   */
  submit: async (dto: ProcessProductStewardshipSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    
    if (dto.programmeDetails && dto.programmeDetails.length > 0) {
      form.append('programmeDetails', JSON.stringify(dto.programmeDetails));
    }
    
    if (dto.qualityManagementDetails !== undefined) {
      form.append('qualityManagementDetails', dto.qualityManagementDetails || '');
    }
    if (dto.eprImplementedDetails !== undefined) {
      form.append('eprImplementedDetails', dto.eprImplementedDetails || '');
    }
    if (dto.eprGreenPackagingDetails !== undefined) {
      form.append('eprGreenPackagingDetails', dto.eprGreenPackagingDetails || '');
    }
    form.append('productStewardshipStatus', String(dto.productStewardshipStatus ?? 0));

    const sea = fileListFromPayload(dto.seaSupportingDocumentsFiles, dto.seaSupportingDocumentsFile ?? null);
    const qm = fileListFromPayload(dto.qmSupportingDocumentsFiles, dto.qmSupportingDocumentsFile ?? null);
    const epr = fileListFromPayload(dto.eprSupportingDocumentsFiles, dto.eprSupportingDocumentsFile ?? null);

    if (dto.seaSupportingDocumentsFileName !== undefined || sea.length > 0) {
      form.append(
        'seaSupportingDocumentsFileName',
        sea.length > 0 ? sea.map((f) => f.name).join(',') : dto.seaSupportingDocumentsFileName || ''
      );
    }
    if (dto.qmSupportingDocumentsFileName !== undefined || qm.length > 0) {
      form.append(
        'qmSupportingDocumentsFileName',
        qm.length > 0 ? qm.map((f) => f.name).join(',') : dto.qmSupportingDocumentsFileName || ''
      );
    }
    if (dto.eprSupportingDocumentsFileName !== undefined || epr.length > 0) {
      form.append(
        'eprSupportingDocumentsFileName',
        epr.length > 0 ? epr.map((f) => f.name).join(',') : dto.eprSupportingDocumentsFileName || ''
      );
    }

    sea.forEach((f) => form.append('seaSupportingDocumentsFile', f));
    qm.forEach((f) => form.append('qmSupportingDocumentsFile', f));
    epr.forEach((f) => form.append('eprSupportingDocumentsFile', f));

    return api.post('/process-product-stewardship', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
