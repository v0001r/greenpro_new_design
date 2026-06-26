import api from '@/utils/api';

/** Matches backend AnyFilesInterceptor limit for product-performance. */
export const PRODUCT_PERFORMANCE_MAX_FILES = 20;

export interface TestReportItem {
  productName: string;
  testReportFileName: string;
  /** Renew API may require per-row EOI when multiple products exist on the URN. */
  eoiNo?: string;
}

export interface ProductPerformanceSubmitDto {
  urnNo: string;
  /** Some renew endpoints still validate `eoiNo`; resolved from quick-view when omitted. */
  eoiNo?: string;
  productPerformanceStatus?: number; // 0=Pending, 1=Completed
  renewalType?: number;
  /** Full table snapshot from the form (replace — same as Product Design measuresAndBenefits). */
  testReports: TestReportItem[];
  /** New dropzone files only; existing docs retained via existingDocumentIds. */
  files?: File[];
  existingDocumentIds?: number[];
}

export type ProductPerformanceApiBody = {
  success?: boolean;
  message?: string;
  data?: {
    testReports?: TestReportItem[];
    testReportFiles?: number;
    meta?: {
      testReports?: TestReportItem[];
      filesUploaded?: number;
    };
    [key: string]: unknown;
  };
  meta?: {
    testReports?: TestReportItem[];
    filesUploaded?: number;
  };
};

export function parseProductPerformanceSubmitResult(response: ProductPerformanceApiBody | null | undefined) {
  const payload = response?.data;
  const meta = response?.meta ?? payload?.meta;
  const filesUploaded = Number(meta?.filesUploaded ?? 0);
  const testReports = meta?.testReports ?? payload?.testReports ?? [];
  return {
    filesUploaded,
    testReports: Array.isArray(testReports) ? testReports : [],
    message: response?.message,
  };
}

export const productPerformanceService = {
  submit: async (dto: ProductPerformanceSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    if (dto.eoiNo?.trim()) {
      form.append('eoiNo', dto.eoiNo.trim());
    }
    form.append('productPerformanceStatus', String(dto.productPerformanceStatus ?? 0));
    if (dto.renewalType !== undefined && dto.renewalType !== null) {
      form.append('renewalType', String(dto.renewalType));
    }

    form.append('testReports', JSON.stringify(dto.testReports ?? []));

    const keepIds = (dto.existingDocumentIds ?? []).filter((id) => Number.isFinite(id) && id > 0);
    if (keepIds.length > 0) {
      form.append('existingDocumentIds', JSON.stringify(keepIds));
    }

    const files = (dto.files ?? []).slice(0, PRODUCT_PERFORMANCE_MAX_FILES);
    files.forEach((file) => {
      form.append('files', file, file.name);
    });

    return api.post<ProductPerformanceApiBody>('/product-performance', form);
  },
};
