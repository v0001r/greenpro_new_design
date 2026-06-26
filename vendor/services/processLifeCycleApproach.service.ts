import api from '@/utils/api';

function fileListFromPayload(multi: File[] | undefined, single: File | null | undefined): File[] {
  if (multi && multi.length > 0) return multi;
  if (single) return [single];
  return [];
}

export interface ProcessLifeCycleApproachSubmitDto {
  urnNo: string;
  lifeCycleImplementationDetails?: string;
  processLifeCycleApproachStatus?: number; // 0=Pending, 1=Completed
  lifeCycleAssesmentReportsFileName?: string;
  lifeCycleAssesmentReportsFile?: File | null;
  lifeCycleAssesmentReportsFiles?: File[];
  lifeCycleImplementationDocumentsFileName?: string;
  lifeCycleImplementationDocumentsFile?: File | null;
  lifeCycleImplementationDocumentsFiles?: File[];
}

export const processLifeCycleApproachService = {
  /**
   * Create process life cycle approach data (text + file uploads)
   * API endpoint: POST /process-life-cycle-approach
   */
  submit: async (dto: ProcessLifeCycleApproachSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    if (dto.lifeCycleImplementationDetails !== undefined) {
      form.append('lifeCycleImplementationDetails', dto.lifeCycleImplementationDetails || '');
    }
    form.append('processLifeCycleApproachStatus', String(dto.processLifeCycleApproachStatus ?? 0));

    const reports = fileListFromPayload(dto.lifeCycleAssesmentReportsFiles, dto.lifeCycleAssesmentReportsFile ?? null);
    const impl = fileListFromPayload(
      dto.lifeCycleImplementationDocumentsFiles,
      dto.lifeCycleImplementationDocumentsFile ?? null
    );

    if (dto.lifeCycleAssesmentReportsFileName !== undefined || reports.length > 0) {
      form.append(
        'lifeCycleAssesmentReportsFileName',
        reports.length > 0 ? reports.map((f) => f.name).join(',') : dto.lifeCycleAssesmentReportsFileName || ''
      );
    }
    if (dto.lifeCycleImplementationDocumentsFileName !== undefined || impl.length > 0) {
      form.append(
        'lifeCycleImplementationDocumentsFileName',
        impl.length > 0 ? impl.map((f) => f.name).join(',') : dto.lifeCycleImplementationDocumentsFileName || ''
      );
    }

    reports.forEach((f) => form.append('lifeCycleAssesmentReportsFile', f));
    impl.forEach((f) => form.append('lifeCycleImplementationDocumentsFile', f));

    return api.post('/process-life-cycle-approach', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
