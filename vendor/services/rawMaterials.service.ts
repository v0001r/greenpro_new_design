import api from '@/utils/api';
import { prohibitedSolventsProductsFromFormTable } from '@/lib/rawMaterialsProhibitedSolventsSubmit';
import {
  appendOneMultipartFile,
  fileListFromPayload,
  postRawMaterialsOneFilePerRequest,
  rawMaterialsMultipartPost,
  RAW_MATERIALS_MULTIPART_HEADERS,
} from '@/lib/rawMaterialsMultipartSubmit';

export interface RawMaterialsHazardousProductDto {
  urnNo: string;
  eoiNo?: string;
  productsName: string;
  productsTestReport?: string;
  productsTestReportFileName: string;
  productsTestReportFile?: File;
  productsTestReportFiles?: File[];
}

export interface RawMaterialsHazardousDetailsDto {
  urnNo: string;
  eoiNo?: string;
  details: string;
}

export interface RawMaterialsRecycledContentUnitDto {
  unitName: string;
  year: number;
  unit1: number;
  yeardata1: number | null;
  unit2: number;
  yeardata2: number | null;
}

export interface RawMaterialsRecycledContentPostDto {
  urnNo: string;
  vendorId: string;
  recycledContentFileName?: string;
  recycledContentFile?: File | null;
  recycledContentFiles?: File[];
  units: RawMaterialsRecycledContentUnitDto[];
}

export interface RawMaterialsRecycledContentApiUnit {
  rawMaterialsRecycledContentId?: number;
  unitName: string;
  year: number;
  unit1: number;
  yeardata1: number | null;
  unit2: number;
  yeardata2: number | null;
  yeardata3: number;
}

export interface RawMaterialsRecycledContentApiData {
  urnNo: string;
  vendorId: string;
  units: RawMaterialsRecycledContentApiUnit[];
}

export interface RawMaterialsRegionalMaterialsPostDto {
  urnNo: string;
  vendorId: string;
  regionalMaterialsFileName?: string;
  regionalMaterialsFile?: File | null;
  regionalMaterialsFiles?: File[];
  units: RawMaterialsRecycledContentUnitDto[];
}

export interface RawMaterialsRapidlyRenewableMaterialsPostDto {
  urnNo: string;
  vendorId: string;
  rapidlyRenewableFileName?: string;
  rapidlyRenewableFile?: File | null;
  rapidlyRenewableFiles?: File[];
  units: RawMaterialsRecycledContentUnitDto[];
}

export interface RawMaterialsGreenSupplyPostDto {
  urnNo: string;
  awarenessAndEducation: string;
  measuresImplemented: string;
  greenSupplyFileName?: string;
  greenSupplyFile?: File | null;
  greenSupplyFiles?: File[];
}

export interface RawMaterialsFormaldehydePostDto {
  urnNo: string;
  productsName: string;
  productsTestReport: string;
  formaldehydeFileName?: string;
  formaldehydeFile?: File | null;
  formaldehydeFiles?: File[];
}

export interface RawMaterialsRecoveryPostDto {
  urnNo: string;
  vendorId: string;
  recoveryFileName?: string;
  recoveryFile?: File | null;
  recoveryFiles?: File[];
  units: RawMaterialsRecycledContentUnitDto[];
}

export interface RawMaterialsOzoneGwpPostDto {
  urnNo: string;
  ozoneReportFileName?: string;
  ozoneReportFile?: File | null;
  ozoneReportFiles?: File[];
}

export interface RawMaterialsProhibitedFlamePostDto {
  urnNo: string;
  measuresImplemented: string;
  prohibitedFlameFileName?: string;
  prohibitedFlameFile?: File | null;
  prohibitedFlameFiles?: File[];
}

export interface RawMaterialsProhibitedFlameSolventsPostDto {
  urnNo: string;
  details: string;
  /** Full product table snapshot (optional JSON on multipart details POST). */
  products?: RawMaterialsProhibitedFlameSolventsProductRowDto[];
  prohibitedFlameSolventsFileName?: string;
  prohibitedFlameSolventsFile?: File | null;
  prohibitedFlameSolventsFiles?: File[];
}

export interface RawMaterialsProhibitedFlameSolventsProductDto {
  urnNo: string;
  productsName: string;
  productsTestReport: string;
  /** When true on the first row of a save, API deletes existing product rows for the URN before insert. */
  replaceTable?: boolean;
  rowIndex?: number;
  totalRows?: number;
}

export interface RawMaterialsProhibitedFlameSolventsProductRowDto {
  productsName: string;
  productsTestReport: string;
}

export interface RawMaterialsReduceEnvironmentalUnitDto {
  location: string;
  enhancementOfMinesLife: string;
  topsoilConservation: string;
  waterTableManagement: string;
  restorationOfSpentMines: string;
  greenBeltDevelopmentAndBioDiversity: string;
}

export interface RawMaterialsReduceEnvironmentalPostDto {
  urnNo: string;
  /** Full snapshot of mine rows for this URN (replaces all existing rows on the API). */
  units: RawMaterialsReduceEnvironmentalUnitDto[];
  reduceEnvironmentalFileName?: string;
  reduceEnvironmentalFile?: File | null;
  reduceEnvironmentalFiles?: File[];
}

export interface RawMaterialsUtilizationPostDto {
  urnNo: string;
  details: string;
  utilizationFileName?: string;
  utilizationFile?: File | null;
  utilizationFiles?: File[];
}

export interface RawMaterialsUtilizationManufacturingUnitDto {
  unitName: string;
  year: number;
  yeardata1: number | null;
  yeardata2: number | null;
  yeardata3: number;
}

export interface RawMaterialsUtilizationManufacturingUnitsPostDto {
  urnNo: string;
  units: RawMaterialsUtilizationManufacturingUnitDto[];
}

export interface RawMaterialsOptimizationOfRawMixPostDto {
  urnNo: string;
  optimizationOfRawMixFileName?: string;
  optimizationOfRawMixFile?: File | null;
  optimizationOfRawMixFiles?: File[];
  units: RawMaterialsUtilizationManufacturingUnitDto[];
}

export interface RawMaterialsAdditivesUnitDto {
  unitName: string;
  year: number;
  year1: number | null;
  year2: number | null;
  year3: number | null;
  year1a: number | null;
  year2a: number | null;
  year3a: number | null;
  year1b: number | null;
  year2b: number | null;
  year3b: number | null;
  year2c?: number | null;
  year3c?: number | null;
  ppc?: string;
  psc?: string;
  coc?: string;
  percentcoc?: string;
}

export interface RawMaterialsAdditivesPostDto {
  urnNo: string;
  additivesFileName?: string;
  additivesFile?: File | null;
  additivesFiles?: File[];
  units: RawMaterialsAdditivesUnitDto[];
}

export interface RawMaterialsUtilizationRmcPostDto {
  urnNo: string;
  utilizationRmcFileName?: string;
  utilizationRmcFile?: File | null;
  utilizationRmcFiles?: File[];
  [key: string]: string | number | File | File[] | null | undefined;
}

function appendHazardousProductFields(form: FormData, dto: RawMaterialsHazardousProductDto) {
  form.append('urnNo', dto.urnNo);
  if (dto.eoiNo) form.append('eoiNo', dto.eoiNo);
  form.append('productsName', dto.productsName);
  if (dto.productsTestReport) form.append('productsTestReport', dto.productsTestReport);
}

async function postGreenSupplyOnce(payload: RawMaterialsGreenSupplyPostDto, file: File | null) {
  const buildForm = (useTypoKeys: boolean) => {
    const form = new FormData();
    form.append('urnNo', payload.urnNo);
    form.append('awarenessAndEducation', payload.awarenessAndEducation);
    form.append('measuresImplemented', payload.measuresImplemented);
    appendOneMultipartFile(
      form,
      useTypoKeys ? 'greenSuplyFile' : 'greenSupplyFile',
      useTypoKeys ? 'greenSuplyFileName' : 'greenSupplyFileName',
      file,
      payload.greenSupplyFileName
    );
    return form;
  };

  try {
    return await rawMaterialsMultipartPost('/raw-materials-green-suply', buildForm(false));
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 400 || status === 404 || status === 415 || status === 422) {
      try {
        return await rawMaterialsMultipartPost('/raw-materials-green-suply', buildForm(true));
      } catch (retryError: unknown) {
        const retryStatus = (retryError as { response?: { status?: number } })?.response?.status;
        if (retryStatus === 404) {
          return rawMaterialsMultipartPost('/raw-materials-green-supply', buildForm(false));
        }
        throw retryError;
      }
    }
    if (status === 404) {
      return rawMaterialsMultipartPost('/raw-materials-green-supply', buildForm(false));
    }
    throw error;
  }
}

async function postReduceEnvironmentalForm(form: FormData) {
  try {
    return await rawMaterialsMultipartPost('/raw-materials-reduce-enviromental', form);
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status && [400, 404, 415, 422].includes(status)) {
      return rawMaterialsMultipartPost('/raw-materials-reduce-environmental', form);
    }
    throw error;
  }
}

async function postRapidlyRenewableForm(form: FormData) {
  try {
    return await rawMaterialsMultipartPost('/raw-materials-rapdly-renewable-materials', form);
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      return rawMaterialsMultipartPost('/raw-materials-rapidly-renewable-materials', form);
    }
    throw error;
  }
}

export const rawMaterialsService = {
  /**
   * Submit hazardous products record
   * API endpoint: POST /raw-materials-hazardous-products
   */
  submitHazardousProduct: async (dto: RawMaterialsHazardousProductDto) => {
    const testFiles = fileListFromPayload(dto.productsTestReportFiles, dto.productsTestReportFile ?? null);
    const hasProductText = Boolean(
      String(dto.productsName ?? '').trim() || String(dto.productsTestReport ?? '').trim()
    );
    const post = (form: FormData) =>
      rawMaterialsMultipartPost('/raw-materials-hazardous-products', form);

    // Document-only uploads: backend accepts multiple files in one AnyFiles request.
    if (!hasProductText && testFiles.length > 1) {
      const form = new FormData();
      appendHazardousProductFields(form, dto);
      testFiles.forEach((f) => form.append('productsTestReportFile', f));
      form.append('productsTestReportFileName', testFiles.map((f) => f.name).join(','));
      return post(form);
    }

    return postRawMaterialsOneFilePerRequest(post, testFiles, (form, file) => {
      appendHazardousProductFields(form, dto);
      if (file) {
        appendOneMultipartFile(form, 'productsTestReportFile', 'productsTestReportFileName', file);
      } else {
        form.append('productsTestReportFileName', dto.productsTestReportFileName);
      }
    });
  },

  /** Test details textarea — POST /raw-materials-hazardous */
  submitHazardousDetails: async (dto: RawMaterialsHazardousDetailsDto) => {
    const form = new FormData();
    form.append('urnNo', dto.urnNo);
    if (dto.eoiNo) form.append('eoiNo', dto.eoiNo);
    form.append('details', dto.details);
    return rawMaterialsMultipartPost('/raw-materials-hazardous', form);
  },

  submitRecycledContent: async (payload: RawMaterialsRecycledContentPostDto) => {
    const files = fileListFromPayload(payload.recycledContentFiles, payload.recycledContentFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) =>
        api.post<{ success: boolean; data: RawMaterialsRecycledContentApiData }>(
          '/raw-materials-recycled-content',
          form,
          { headers: RAW_MATERIALS_MULTIPART_HEADERS }
        ),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('vendorId', payload.vendorId);
        form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
        appendOneMultipartFile(
          form,
          'recycledContentFile',
          'recycledContentFileName',
          file,
          payload.recycledContentFileName
        );
      }
    );
  },

  submitRegionalMaterials: async (payload: RawMaterialsRegionalMaterialsPostDto) => {
    const files = fileListFromPayload(payload.regionalMaterialsFiles, payload.regionalMaterialsFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) =>
        api.post<{ success: boolean; data: RawMaterialsRecycledContentApiData }>(
          '/raw-materials-regional-materials',
          form,
          { headers: RAW_MATERIALS_MULTIPART_HEADERS }
        ),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('vendorId', payload.vendorId);
        form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
        if (file) {
          form.append('regionalMaterialsFileName', file.name);
          form.append('reginalMaterialsFileName', file.name);
          form.append('regionalMaterialsFile', file);
          form.append('reginalMaterialsFile', file);
        } else if (payload.regionalMaterialsFileName) {
          form.append('regionalMaterialsFileName', payload.regionalMaterialsFileName);
          form.append('reginalMaterialsFileName', payload.regionalMaterialsFileName);
        }
      }
    );
  },

  submitRapidlyRenewableMaterials: async (payload: RawMaterialsRapidlyRenewableMaterialsPostDto) => {
    const files = fileListFromPayload(payload.rapidlyRenewableFiles, payload.rapidlyRenewableFile ?? null);
    return postRawMaterialsOneFilePerRequest(postRapidlyRenewableForm, files, (form, file) => {
      form.append('urnNo', payload.urnNo);
      form.append('vendorId', payload.vendorId);
      form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
      if (file) {
        form.append('rapidlyRenewableFileName', file.name);
        form.append('rapdlyRenewableFileName', file.name);
        form.append('rapidlyRenewableFile', file);
        form.append('rapdlyRenewableFile', file);
      } else if (payload.rapidlyRenewableFileName) {
        form.append('rapidlyRenewableFileName', payload.rapidlyRenewableFileName);
        form.append('rapdlyRenewableFileName', payload.rapidlyRenewableFileName);
      }
    });
  },

  submitGreenSupply: async (payload: RawMaterialsGreenSupplyPostDto) => {
    const files = fileListFromPayload(payload.greenSupplyFiles, payload.greenSupplyFile ?? null);
    const batch: Array<File | null> = files.length > 0 ? files : [null];
    let lastResponse: unknown;
    for (const file of batch) {
      lastResponse = await postGreenSupplyOnce(payload, file);
    }
    return lastResponse;
  },

  submitFormaldehydeElimination: async (payload: RawMaterialsFormaldehydePostDto) => {
    const files = fileListFromPayload(payload.formaldehydeFiles, payload.formaldehydeFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) => rawMaterialsMultipartPost('/raw-materials-elimination-of-formaldehyde', form),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('productsName', payload.productsName);
        form.append('productsTestReport', payload.productsTestReport);
        appendOneMultipartFile(
          form,
          'formaldehydeFile',
          'formaldehydeFileName',
          file,
          payload.formaldehydeFileName
        );
      }
    );
  },

  submitRecovery: async (payload: RawMaterialsRecoveryPostDto) => {
    const files = fileListFromPayload(payload.recoveryFiles, payload.recoveryFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) =>
        api.post<{ success: boolean; data: RawMaterialsRecycledContentApiData }>(
          '/raw-materials-recovery',
          form,
          { headers: RAW_MATERIALS_MULTIPART_HEADERS }
        ),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('vendorId', payload.vendorId);
        form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
        appendOneMultipartFile(form, 'recoveryFile', 'recoveryFileName', file, payload.recoveryFileName);
      }
    );
  },

  submitOzoneGwpElimination: async (payload: RawMaterialsOzoneGwpPostDto) => {
    const files = fileListFromPayload(payload.ozoneReportFiles, payload.ozoneReportFile ?? null);

    const postForm = async (form: FormData) => {
      try {
        return await rawMaterialsMultipartPost(
          '/raw-materials-elimination-of-ozone-depleting-global-warming-substances',
          form
        );
      } catch (error: unknown) {
        const message = String(
          (error as { response?: { data?: { message?: string } } })?.response?.data?.message ?? ''
        ).toLowerCase();
        if (message.includes('unexpected field')) {
          const retry = new FormData();
          form.forEach((value, key) => {
            if (key !== 'ozoneReportFileName') retry.append(key, value);
          });
          return rawMaterialsMultipartPost(
            '/raw-materials-elimination-of-ozone-depleting-global-warming-substances',
            retry
          );
        }
        throw error;
      }
    };

    return postRawMaterialsOneFilePerRequest(postForm, files, (form, file) => {
      form.append('urnNo', payload.urnNo);
      appendOneMultipartFile(form, 'ozoneReportFile', 'ozoneReportFileName', file, payload.ozoneReportFileName);
    });
  },

  submitProhibitedFlameElimination: async (payload: RawMaterialsProhibitedFlamePostDto) => {
    const files = fileListFromPayload(payload.prohibitedFlameFiles, payload.prohibitedFlameFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) => rawMaterialsMultipartPost('/raw-materials-elimination-of-prohibited-flame', form),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('measuresImplemented', payload.measuresImplemented);
        appendOneMultipartFile(
          form,
          'prohibitedFlameFile',
          'prohibitedFlameFileName',
          file,
          payload.prohibitedFlameFileName
        );
      }
    );
  },

  submitProhibitedFlameSolvents: async (payload: RawMaterialsProhibitedFlameSolventsPostDto) => {
    const files = fileListFromPayload(
      payload.prohibitedFlameSolventsFiles,
      payload.prohibitedFlameSolventsFile ?? null
    );
    return postRawMaterialsOneFilePerRequest(
      (form) =>
        rawMaterialsMultipartPost('/raw-materials-elimination-of-prohibited-flame-solvents', form),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('details', payload.details);
        if (Array.isArray(payload.products) && payload.products.length > 0) {
          form.append('products', JSON.stringify(payload.products));
        }
        appendOneMultipartFile(
          form,
          'prohibitedFlameSolventsFile',
          'prohibitedFlameSolventsFileName',
          file,
          payload.prohibitedFlameSolventsFileName
        );
      }
    );
  },

  submitProhibitedFlameSolventsProduct: async (payload: RawMaterialsProhibitedFlameSolventsProductDto) => {
    return api.post('/raw-materials-elimination-of-prohibited-flame-solvents-products', payload);
  },

  /**
   * Save the full prohibited-solvents product table for a URN (all rows).
   * Tries batch replace first; falls back to per-row multipart POST with replaceTable on row 0.
   */
  submitProhibitedFlameSolventsProducts: async (
    urnNo: string,
    rows: Array<{ productName: string; testReportReference: string }>,
  ) => {
    const products = prohibitedSolventsProductsFromFormTable(rows);

    if (products.length === 0) return;

    const postProductsReplace = async (path: string) => {
      await api.post(path, { urnNo, products, replaceTable: true });
    };

    try {
      await postProductsReplace('/raw-materials-elimination-of-prohibited-flame-solvents-products/replace');
      return;
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status !== 404 && status !== 405 && status !== 501) {
        throw error;
      }
    }

    try {
      await postProductsReplace('/raw-materials-elimination-of-prohibited-flame-solvents-products');
      return;
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status !== 400 && status !== 404 && status !== 405 && status !== 422 && status !== 501) {
        throw error;
      }
    }

    const postRow = (form: FormData) =>
      rawMaterialsMultipartPost('/raw-materials-elimination-of-prohibited-flame-solvents-products', form);

    for (let i = 0; i < products.length; i++) {
      const form = new FormData();
      form.append('urnNo', urnNo);
      form.append('productsName', products[i].productsName);
      form.append('productsTestReport', products[i].productsTestReport);
      form.append('replaceTable', i === 0 ? 'true' : 'false');
      form.append('rowIndex', String(i));
      form.append('totalRows', String(products.length));
      await postRow(form);
    }
  },

  submitReduceEnvironmental: async (payload: RawMaterialsReduceEnvironmentalPostDto) => {
    const files = fileListFromPayload(
      payload.reduceEnvironmentalFiles,
      payload.reduceEnvironmentalFile ?? null
    );
    return postRawMaterialsOneFilePerRequest(postReduceEnvironmentalForm, files, (form, file) => {
      form.append('urnNo', payload.urnNo);
      form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
      appendOneMultipartFile(
        form,
        'reduceEnvironmentalFile',
        'reduceEnvironmentalFileName',
        file,
        payload.reduceEnvironmentalFileName
      );
    });
  },

  submitUtilization: async (payload: RawMaterialsUtilizationPostDto) => {
    const files = fileListFromPayload(payload.utilizationFiles, payload.utilizationFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) => rawMaterialsMultipartPost('/raw-materials-utilization', form),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('details', payload.details);
        appendOneMultipartFile(
          form,
          'utilizationFile',
          'utilizationFileName',
          file,
          payload.utilizationFileName
        );
      }
    );
  },

  submitUtilizationManufacturingUnits: async (payload: RawMaterialsUtilizationManufacturingUnitsPostDto) => {
    return api.post('/raw-materials-utilization-manufacturing-units', payload);
  },

  submitOptimizationOfRawMix: async (payload: RawMaterialsOptimizationOfRawMixPostDto) => {
    const files = fileListFromPayload(
      payload.optimizationOfRawMixFiles,
      payload.optimizationOfRawMixFile ?? null
    );
    return postRawMaterialsOneFilePerRequest(
      (form) => rawMaterialsMultipartPost('/raw-materials-optimization-of-raw-mix', form),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
        appendOneMultipartFile(
          form,
          'optimizationOfRawMixFile',
          'optimizationOfRawMixFileName',
          file,
          payload.optimizationOfRawMixFileName
        );
      }
    );
  },

  submitAdditives: async (payload: RawMaterialsAdditivesPostDto) => {
    const files = fileListFromPayload(payload.additivesFiles, payload.additivesFile ?? null);
    return postRawMaterialsOneFilePerRequest(
      (form) => rawMaterialsMultipartPost('/raw-materials-additives', form),
      files,
      (form, file) => {
        form.append('urnNo', payload.urnNo);
        form.append('units', JSON.stringify(Array.isArray(payload.units) ? payload.units : []));
        appendOneMultipartFile(form, 'additivesFile', 'additivesFileName', file, payload.additivesFileName);
      }
    );
  },

  submitUtilizationRmc: async (payload: RawMaterialsUtilizationRmcPostDto) => {
    const files = fileListFromPayload(payload.utilizationRmcFiles, payload.utilizationRmcFile ?? null);
    const skip = new Set(['utilizationRmcFile', 'utilizationRmcFiles', 'utilizationRmcFileName']);

    const appendScalarFields = (form: FormData) => {
      Object.entries(payload).forEach(([key, value]) => {
        if (skip.has(key)) return;
        if (value === undefined) return;
        if (value === null) {
          form.append(key, 'null');
          return;
        }
        if (value instanceof File) return;
        if (Array.isArray(value)) return;
        form.append(key, String(value));
      });
    };

    return postRawMaterialsOneFilePerRequest(
      (form) => rawMaterialsMultipartPost('/raw-materials-utilization-rmc', form),
      files,
      (form, file) => {
        appendScalarFields(form);
        appendOneMultipartFile(
          form,
          'utilizationRmcFile',
          'utilizationRmcFileName',
          file,
          payload.utilizationRmcFileName
        );
      }
    );
  },
};
