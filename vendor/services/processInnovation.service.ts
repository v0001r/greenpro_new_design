import api from '@/utils/api';

export const INNOVATION_DOCUMENT_TAGS = ['tech', 'process', 'social'] as const;
export type InnovationDocumentTag = (typeof INNOVATION_DOCUMENT_TAGS)[number];

export function normalizeInnovationDocumentTag(raw: unknown): InnovationDocumentTag {
  const s = String(raw ?? '').toLowerCase().trim();
  if (s === 'process' || s === 'social' || s === 'tech') return s;
  return 'tech';
}

/** Stable key for pending File rows (tag map + multipart order). */
export function innovationPendingDocumentFileKey(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

function fileListFromPayload(multi: File[] | undefined, single: File | null | undefined): File[] {
  if (multi && multi.length > 0) return multi;
  if (single) return [single];
  return [];
}

export interface ProcessInnovationSubmitDto {
  urnNo: string;
  innovationImplementationDetails?: string;
  processInnovationStatus?: number; // 0=Pending, 1=Completed
  innovationImplementationDocumentsFileName?: string;
  innovationImplementationDocumentsFile?: File | null;
  innovationImplementationDocumentsFiles?: File[];
  /** JSON.stringify(['tech','process',...]) — same order as innovationImplementationDocumentsFile parts */
  innovationDocumentTags?: string;
}

export const processInnovationService = {
  /**
   * Create process innovation data (text + file uploads)
   * API endpoint: POST /process-innovation
   */
  submit: async (dto: ProcessInnovationSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);

    if (dto.innovationImplementationDetails !== undefined) {
      form.append('innovationImplementationDetails', dto.innovationImplementationDetails || '');
    }
    form.append('processInnovationStatus', String(dto.processInnovationStatus ?? 0));

    const docs = fileListFromPayload(
      dto.innovationImplementationDocumentsFiles,
      dto.innovationImplementationDocumentsFile ?? null
    );

    if (dto.innovationImplementationDocumentsFileName !== undefined || docs.length > 0) {
      form.append(
        'innovationImplementationDocumentsFileName',
        docs.length > 0 ? docs.map((f) => f.name).join(',') : dto.innovationImplementationDocumentsFileName || ''
      );
    }

    docs.forEach((f) => form.append('innovationImplementationDocumentsFile', f));

    if (dto.innovationDocumentTags !== undefined && dto.innovationDocumentTags !== '') {
      form.append('innovationDocumentTags', dto.innovationDocumentTags);
    }

    return api.post('/process-innovation', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /**
   * Update documentTag for one innovation implementation document.
   * API endpoint: PATCH /process-innovation/document-tag
   */
  patchDocumentTag: async (dto: {
    urnNo: string;
    productDocumentId: number;
    documentTag: InnovationDocumentTag;
  }) => {
    return api.patch('/process-innovation/document-tag', {
      urnNo: dto.urnNo,
      productDocumentId: dto.productDocumentId,
      documentTag: dto.documentTag,
    });
  },
};
