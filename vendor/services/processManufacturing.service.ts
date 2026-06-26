import api from '@/utils/api';

export interface ProcessManufacturingSubmitDto {
  urnNo: string;
  portableWaterDemand?: string;
  rainWaterHarvesting?: string;
  beyondTheFenceInitiatives?: string;
  totalEnergyConsumption?: number;
  processManufacturingStatus?: number; // 0=Pending, 1=Completed

  // Single file upload support - files array with file names
  files?: Array<{ file: File; fileName: string }>;
}

export const processManufacturingService = {
  /**
   * Create process manufacturing data (text + file uploads)
   * API endpoint: POST /process-manufacturing
   */
  submit: async (dto: ProcessManufacturingSubmitDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    if (dto.portableWaterDemand !== undefined) form.append('portableWaterDemand', dto.portableWaterDemand || '');
    if (dto.rainWaterHarvesting !== undefined) form.append('rainWaterHarvesting', dto.rainWaterHarvesting || '');
    if (dto.beyondTheFenceInitiatives !== undefined)
      form.append('beyondTheFenceInitiatives', dto.beyondTheFenceInitiatives || '');
    if (dto.totalEnergyConsumption !== undefined && dto.totalEnergyConsumption !== null)
      form.append('totalEnergyConsumption', String(dto.totalEnergyConsumption));
    form.append('processManufacturingStatus', String(dto.processManufacturingStatus ?? 0));

    // Handle files without duplicating a single selected file.
    // First selected file -> energy conservation field.
    // Second selected file (if any) -> energy consumption field.
    if (dto.files && dto.files.length > 0) {
      const firstFile = dto.files[0];
      form.append('energyConservationSupportingDocumentsFileName', firstFile.fileName || firstFile.file.name);
      form.append('energyConservationSupportingDocumentsFile', firstFile.file);

      const secondFile = dto.files[1];
      if (secondFile) {
        form.append('energyConsumptionDocumentsFileName', secondFile.fileName || secondFile.file.name);
        form.append('energyConsumptionDocumentsFile', secondFile.file);
      }
    }

    return api.post('/process-manufacturing', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

