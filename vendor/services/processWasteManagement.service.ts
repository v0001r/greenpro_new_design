import api from '@/utils/api';

export interface ProcessWasteManagementSubmitDto {
  urnNo: string;
  wmImplementationDetails?: string;
  processWasteManagementStatus?: number; // 0=Pending, 1=Completed
  files?: Array<{ file: File; fileName: string }>;
}

export const processWasteManagementService = {
  /**
   * Create process waste management data (text + file uploads)
   * API endpoint: POST /process-waste-management
   */
  submit: async (dto: ProcessWasteManagementSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    if (dto.wmImplementationDetails !== undefined) {
      form.append('wmImplementationDetails', dto.wmImplementationDetails || '');
    }
    form.append('processWasteManagementStatus', String(dto.processWasteManagementStatus ?? 0));

    // Handle file uploads (same multipart pattern as process-innovation: comma-joined names + repeated file field).
    if (dto.files && dto.files.length > 0) {
      const names = dto.files.map((entry) => entry.fileName || entry.file.name).join(',');
      form.append('wmSupportingDocumentsFileName', names);
      dto.files.forEach((entry) => {
        form.append('wmSupportingDocumentsFile', entry.file);
      });
    }

    return api.post('/process-waste-management', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
