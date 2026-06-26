import api from '@/utils/api';
import { isCategoryActive } from '@/lib/isCategoryActive';
import { dedupeManufacturingUnits } from '@/lib/processManufacturingAggregate';
import { isRenewEligibleProduct } from '@/lib/renew/renewEligibleProducts';
import { extractVisibleRawMaterialStepsFromUrnDetailsResponse } from '@/lib/resolveVisibleRawMaterialStepIds';
import {
  normalizeVendorUrnListStatusFromApi,
  type VendorEoiUrnStatusLabel,
} from '@/lib/vendorUrnListStatus';
import { sortEoiProductsAscending } from '@/lib/vendorEoiHierarchyUtils';

export type UrnStatusLabel = VendorEoiUrnStatusLabel;

export interface Category {
  _id: string;
  name?: string;
  categoryName?: string;
  description?: string;
  [key: string]: any; // Allow other properties
}

export interface Country {
  _id: string;
  name: string;
  code?: string;
}

export interface State {
  _id: string;
  name: string;
  countryId?: string;
}

export interface Plant {
  plantName: string;
  plantLocation: string;
  countryId: string;
  stateId: string;
  city: string;
}

export interface SingleProductRegistrationDto {
  manufacturerId?: string;
  categoryId: string;
  productName: string;
  productImage?: string; // Optional
  productDetails: string;
  productType?: number; // 0 = Online, 1 = Offline (optional)
  plants: Plant[];
}

export type RegisterProductDto = SingleProductRegistrationDto;

export interface BulkProductRegistrationDto {
  manufacturerId?: string;
  products: RegisterProductDto[];
}

export interface ProductRegistrationResponse {
  success: boolean;
  message: string;
  data?: any;
}

export const productService = {
  /**
   * Active categories only (category_status === 1) for vendor registration and site UI.
   */
  getCategories: async (): Promise<Category[]> => {
    const response = await api.get('/categories', {
      params: { status: 1 },
    });
    let categories: Category[] = [];

    if (response?.data && Array.isArray(response.data)) {
      categories = response.data;
    } else if (Array.isArray(response)) {
      categories = response;
    } else if (response?.categories && Array.isArray(response.categories)) {
      categories = response.categories;
    }

    const activeOnly = categories.filter((cat) =>
      isCategoryActive(cat && typeof cat === 'object' ? (cat as Record<string, unknown>) : {})
    );

    return activeOnly.map((cat: any) => {
      const categoryName = cat.category_name || cat.name || cat.categoryName || cat.title || '';
      return {
        ...cat,
        name: categoryName,
        categoryName: categoryName,
      };
    });
  },

  /**
   * Get all countries
   */
  getCountries: async (): Promise<Country[]> => {
    const response = await api.get('/countries');
    // Handle different response structures
    if (Array.isArray(response)) {
      return response;
    }
    if (response?.data && Array.isArray(response.data)) {
      return response.data;
    }
    if (response?.countries && Array.isArray(response.countries)) {
      return response.countries;
    }
    return [];
  },

  /**
   * Get states by country ID
   */
  getStates: async (countryId: string): Promise<State[]> => {
    const response = await api.get(`/states?countryId=${encodeURIComponent(countryId)}`);
    // Handle different response structures
    if (Array.isArray(response)) {
      return response;
    }
    if (response?.data && Array.isArray(response.data)) {
      return response.data;
    }
    if (response?.states && Array.isArray(response.states)) {
      return response.states;
    }
    return [];
  },

  /**
   * Search country by name
   */
  searchCountry: async (name: string): Promise<Country | null> => {
    try {
      const response = await api.get(`/countries/search?name=${encodeURIComponent(name)}`);
      // Handle different response structures
      // API returns: { success: true, message: "...", data: [{ _id: "...", name: "..." }] }
      if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
        return response.data[0];
      }
      if (response?._id) {
        return response;
      }
      if (response?.data?._id) {
        return response.data;
      }
      if (response?.country?._id) {
        return response.country;
      }
      return null;
    } catch (error) {
      console.error('Error searching country:', error);
      return null;
    }
  },

  /**
   * Search state by name (optionally filter by countryId)
   */
  searchState: async (name: string, countryId?: string): Promise<State | null> => {
    try {
      let url = `/states/search?name=${encodeURIComponent(name)}`;
      if (countryId) {
        url += `&countryId=${countryId}`;
      }
      const response = await api.get(url);
      // Handle different response structures
      // API returns: { success: true, message: "...", data: [{ _id: "...", name: "..." }] }
      if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
        return response.data[0];
      }
      if (response?._id) {
        return response;
      }
      if (response?.data?._id) {
        return response.data;
      }
      if (response?.state?._id) {
        return response.state;
      }
      return null;
    } catch (error) {
      console.error('Error searching state:', error);
      return null;
    }
  },

  /**
   * Register a single product
   */
  registerSingleProduct: async (data: SingleProductRegistrationDto): Promise<ProductRegistrationResponse> => {
    return api.post('/product-registration/single', data);
  },

  /**
   * Register multiple products (bulk)
   */
  registerBulkProducts: async (data: BulkProductRegistrationDto): Promise<ProductRegistrationResponse> => {
    return api.post('/product-registration/bulk', data, { timeout: 120_000 });
  },
};

export interface EOIProduct {
  _id: string;
  eoiNo?: string; // API uses eoiNo
  eoiNumber?: string; // For compatibility
  urnNo?: string; // API uses urnNo
  urnNumber?: string; // For compatibility
  productName: string;
  addedOn?: string; // API uses addedOn
  createdAt?: string; // For compatibility
  categoryId?: string;
  category?: {
    _id: string;
    categoryName?: string; // API uses categoryName
    name?: string;
    category_name?: string;
  };
  status?: number; // API uses status
  productStatus?: number; // For compatibility - 0=pending, 1=submitted, 2=certified, 3=rejected, 4=expired
  /** Contact / address (names vary by API; plants[0] may hold plant-level fields) */
  phone?: string;
  email?: string;
  location?: string;
  state?: string;
  city?: string;
  [key: string]: any;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

export interface EOIListResponse {
  success?: boolean;
  message?: string;
  data?: {
    data?: EOIProduct[];
    pagination?: PaginationInfo;
  };
  products?: EOIProduct[];
  pagination?: PaginationInfo;
  [key: string]: any;
}

export interface EOIListUrnGroup {
  urn: string;
  createdDate: string;
  createdDateIso: string;
  status: UrnStatusLabel;
  totalEoi: number;
  eois: EOIProduct[];
}

export interface EOIListResult {
  /** URN-grouped rows when API returns grouped shape */
  urns: EOIListUrnGroup[];
  /** Flattened EOIs (for export / certified list compatibility) */
  products: EOIProduct[];
  pagination: PaginationInfo;
  grouped: boolean;
}

type ApiUrnListItem = {
  urnNo?: string;
  urn_no?: string;
  urn_number?: string;
  createdDate?: string;
  created_date?: string;
  urnStatus?: string | number;
  urn_status?: string | number;
  totalEoi?: number;
  total_eoi?: number;
  eois?: EOIProduct[];
};

function readUrnNoFromListItem(row: ApiUrnListItem): string {
  return String(row.urnNo ?? row.urn_no ?? row.urn_number ?? '').trim();
}

function formatUrnListDate(value?: string): string {
  if (!value) return 'N/A';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function isUrnGroupedListItem(item: unknown): item is ApiUrnListItem {
  if (!item || typeof item !== 'object') return false;
  const row = item as ApiUrnListItem;
  return readUrnNoFromListItem(row).length > 0 && Array.isArray(row.eois);
}

function mapApiUrnToGroup(item: ApiUrnListItem): EOIListUrnGroup {
  const urn = readUrnNoFromListItem(item) || 'N/A';
  const created = item.createdDate ?? item.created_date;
  const eois = (Array.isArray(item.eois) ? item.eois : []).map((e) => ({
    ...e,
    urnNo: e.urnNo || urn,
  }));
  return {
    urn,
    createdDate: formatUrnListDate(created),
    createdDateIso: String(created ?? ''),
    status: normalizeVendorUrnListStatusFromApi(item.urnStatus ?? item.urn_status, eois),
    totalEoi: Number(item.totalEoi ?? item.total_eoi ?? eois.length) || eois.length,
    eois,
  };
}

function readListPagination(
  source: Record<string, unknown> | undefined,
  page: number,
  limit: number
): PaginationInfo | null {
  if (!source) return null;
  const totalRaw = source.totalCount ?? source.total_count ?? source.total;
  const totalCount = Number(totalRaw);
  const totalPagesRaw = source.totalPages ?? source.total_pages;
  const pageNum = Number(source.page ?? page) || page;
  const limitNum = Number(source.limit ?? limit) || limit;
  const totalPages =
    Number(totalPagesRaw) ||
    (Number.isFinite(totalCount) && totalCount > 0 ? Math.ceil(totalCount / limitNum) : 1);
  return {
    page: pageNum,
    limit: limitNum,
    totalCount: Number.isFinite(totalCount) ? totalCount : 0,
    totalPages: Math.max(1, totalPages),
  };
}

export interface UrnProductDetailsResponseItem {
  product_details: {
    _id: string;
    productId: number;
    eoiNo: string;
    urnNo: string;
    productName: string;
    plantCount: number;
    productDetails: string;
    productType: number;
    productStatus: number;
    productRenewStatus: number;
    urnStatus: number;
    createdDate: string;
    updatedDate: string;
  };
  product_details_list?: Array<{
    _id?: string;
    productId?: number;
    eoiNo?: string;
    urnNo?: string;
    productName?: string;
    plantCount?: number;
    productStatus?: number;
    urnStatus?: number;
    [key: string]: any;
  }>;
  category: {
    _id: string;
    categoryName: string;
  };
  manufacturer: {
    _id: string;
    manufacturerName: string;
    gpInternalId: string;
    manufacturerInitial: string;
    manufacturerStatus: number;
  };
  vendor: {
    _id: string;
    vendorName: string;
    vendorEmail: string;
    vendorPhone: string;
    vendorDesignation: string;
    vendorGst: string;
    vendorStatus: number;
  };
  plants: Array<{
    _id: string;
    productPlantId: number;
    productId: string;
    vendorId: string;
    categoryId: string;
    manufacturerId: string;
    urnNo: string;
    eoiNo: string;
    plantName: string;
    plantLocation: string;
    countryId: string;
    stateId: string;
    city: string;
    plantStatus: number;
    createdDate: string;
    [key: string]: any;
  }>;
  payments: Array<{
    _id: string;
    paymentId: number;
    urnNo: string;
    vendorId: string;
    quoteAmount: number;
    quoteGstAmount: number;
    quoteTdsAmount: number;
    quoteTotal: number;
    proposalFile: string;
    adminGstNo: string;
    vendorGstNo: string;
    paymentType: string;
    paymentMode: string;
    onlinePaymentId: number | string;
    paymentReferenceNo: string;
    productsToBeCertified: string;
    paymentStatus: number;
    vendorProposalApprovalStatus?: number;
    vendor_proposal_approval_status?: number;
    proposalRejectionRemarks?: string;
    proposal_rejection_remarks?: string;
    paymentRejectionRemarks?: string;
    payment_rejection_remarks?: string;
    adminPaymentRejectionRemarks?: string;
    admin_payment_rejection_remarks?: string;
    createdDate: string;
    updatedDate: string;
    [key: string]: any;
  }>;
  product_design?: {
    _id: string;
    productDesignId: number;
    urnNo: string;
    ecoVisionUpload: number;
    statergies: string;
    /** Correct spelling (API submit / newer GET). */
    strategies?: string;
    productDesignSupportingDocument: number;
    productDesignStatus: number;
    measuresAndBenefits: Array<{
      measuresImplemented: string;
      benefitsAchieved: string;
      _id: string;
    }>;
    createdDate: string;
    updatedDate: string;
  };
  product_design_measures?: Array<{
    _id: string;
    productDesignMeasureId: number;
    urnNo: string;
    productDesignId: number;
    measures: string;
    benefits: string;
    createdDate: string;
    updatedDate: string;
  }>;
  product_design_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'eco_vision_upload' or 'supporting_documents'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Product Performance — one block per URN (same pattern as product_design)
  product_performance?: {
    _id?: string;
    productPerformanceId?: number;
    urnNo?: string;
    renewalType?: number;
    productPerformanceStatus?: number;
    /** Count of uploaded test report files (e.g. 3), not a 0/1 flag. */
    testReportFiles?: number;
    testReports?: Array<{
      productName?: string;
      testReportFileName?: string;
      _id?: string;
      [key: string]: any;
    }>;
    createdDate?: string;
    updatedDate?: string;
    [key: string]: any;
  } | null;
  product_performance_test_reports?: Array<{
    productName?: string;
    testReportFileName?: string;
    test_report_file_name?: string;
    product_name?: string;
    [key: string]: any;
  }>;
  product_performance_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string;
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Raw Materials Hazardous Products (optional in URN details response)
  /** Backend may return a single object or an array with one record. */
  raw_materials_hazardous?:
    | {
        details?: string;
        eoiNo?: string;
        urnNo?: string;
        rawMaterialsHazardousId?: number;
      }
    | Array<{
        details?: string;
        eoiNo?: string;
        urnNo?: string;
        rawMaterialsHazardousId?: number;
      }>;
  raw_materials_hazardous_products?: Array<{
    _id: string;
    rawMaterialsHazardousProductsId: number;
    urnNo: string;
    vendorId: string;
    productsName: string;
    productsTestReport?: string;
    productsTestReportFileName?: string;
    createdDate: string;
    updatedDate: string;
  }>;
  raw_materials_hazardous_products_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'products_test_report'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Process Manufacturing (optional in URN details response)
  process_manufacturing?: {
    _id: string;
    processManufacturingId: number;
    vendorId: string;
    urnNo: string;
    energyConservationSupportingDocuments: number;
    portableWaterDemand?: string;
    rainWaterHarvesting?: string;
    beyondTheFenceInitiatives?: string;
    totalEnergyConsumption?: number;
    energyConsumptionDocuments: number;
    processManufacturingStatus: number;
    createdDate: string;
    updatedDate: string;
  };
  process_manufacturing_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'energy_conservation_supporting_documents' or 'energy_consumption_documents'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;
  process_mp_manufacturing_units?: Array<{
    _id: string;
    processMpManufacturingUnitId: number;
    vendorId: string;
    urnNo: string;
    unitName: string;
    renewableEnergyUtilization: string;
    ecdYear1: string;
    ecdYear2: string;
    ecdYear3: string;
    ecdProductionUnit: string;
    ecdProductionYear1: number;
    ecdProductionYear2: number;
    ecdProductionYear3: number;
    ecdElectricUnit: string;
    ecdElectricYear1: number;
    ecdElectricYear2: number;
    ecdElectricYear3: number;
    ecdThermalUnitFuel1: string;
    ecdThermalUnitFuel2: string;
    ecdThermalUnitFuel3: string;
    ecdThermalFuel1Year1: number;
    ecdThermalFuel1Year2: number;
    ecdThermalFuel1Year3: number;
    ecdThermalFuel2Year1: number;
    ecdThermalFuel2Year2: number;
    ecdThermalFuel2Year3: number;
    ecdThermalFuel3Year1: number;
    ecdThermalFuel3Year2: number;
    ecdThermalFuel3Year3: number;
    ecdCalorificFuel1Year1: number;
    ecdCalorificFuel1Year2: number;
    ecdCalorificFuel1Year3: number;
    ecdCalorificFuel2Year1: number;
    ecdCalorificFuel2Year2: number;
    ecdCalorificFuel2Year3: number;
    ecdCalorificFuel3Year1: number;
    ecdCalorificFuel3Year2: number;
    ecdCalorificFuel3Year3: number;
    ecdTextareaNewUnits?: string;
    wcdYear1: string;
    wcdYear2: string;
    wcdYear3: string;
    wcdProductionUnit: string;
    wcdWaterUnit: string;
    wcdProductionYear1: number;
    wcdProductionYear2: number;
    wcdProductionYear3: number;
    wcdWaterYear1: number;
    wcdWaterYear2: number;
    wcdWaterYear3: number;
    reYear: string;
    reSolarPhotovoltaic: number;
    reWind: number;
    reBiomass: number;
    reSolarThermal: number;
    reOthersUnit: string;
    reOthers: number;
    offsiteRenewablePower: number;
    processMpManufacturingUnitStatus: number;
    calculateBulkSec?: number;
    calculateBulkSwc?: number;
    calculateBulkSecMultipled?: string;
    calculateBulkSwcMultipled?: string;
    energyConsumptionDetails?: {
      specificElectricalEnergyConsumption?: {
        year1?: number;
        year2?: number;
        year3?: number;
      };
      reductionInSpecificElectricalEnergyConsumption?: {
        year1?: number;
        year2?: number;
        year3?: number;
      };
      specificWaterConsumption?: {
        year1?: number;
        year2?: number;
        year3?: number;
      };
      reductionInSpecificWaterConsumption?: {
        year1?: number;
        year2?: number;
        year3?: number;
      };
    };
    energy_consumption_details?: {
      specific_electrical_energy_consumption?: {
        year_1?: number;
        year_2?: number;
        year_3?: number;
      };
      reduction_in_specific_electrical_energy_consumption?: {
        year_1?: number;
        year_2?: number;
        year_3?: number;
      };
      specific_water_consumption?: {
        year_1?: number;
        year_2?: number;
        year_3?: number;
      };
      reduction_in_specific_water_consumption?: {
        year_1?: number;
        year_2?: number;
        year_3?: number;
      };
    };
    measuresImplementedMpUnits?: string;
    detailsOfRainWaterHarvestingMpUnits?: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Process Waste Management (optional in URN details response)
  process_waste_management?: {
    _id: string;
    processWasteManagementId: number;
    vendorId: string;
    urnNo: string;
    wmImplementationDetails?: string;
    wmSupportingDocuments: number;
    processWasteManagementStatus: number;
    createdDate: string;
    updatedDate: string;
  };
  process_waste_management_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'wm_supporting_documents'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;
  process_wm_manufacturing_units?: Array<{
    _id: string;
    processWmManufacturingUnitId: number;
    vendorId: string;
    urnNo: string;
    unitName: string;
    hazardousWasteYear1: string;
    hazardousWasteYear2: string;
    hazardousWasteYear3: string;
    hazardousWasteProductionUnit: string;
    hazardousWasteQuantityUnit: string;
    hazardousWasteProductionYear1: number;
    hazardousWasteProductionYear2: number;
    hazardousWasteProductionYear3: number;
    hazardousWasteQuantityYear1: number;
    hazardousWasteQuantityYear2: number;
    hazardousWasteQuantityYear3: number;
    nonHazardousWasteYear1: string;
    nonHazardousWasteYear2: string;
    nonHazardousWasteYear3: string;
    nonHazardousWasteProductionUnit: string;
    nonHazardousWasteWaterUnit: string;
    nonHazardousWasteProductionYear1: number;
    nonHazardousWasteProductionYear2: number;
    nonHazardousWasteProductionYear3: number;
    nonHazardousWasteWaterYear1: number;
    nonHazardousWasteWaterYear2: number;
    nonHazardousWasteWaterYear3: number;
    calculateBulkRshwd: number;
    calculateBulkRsnhwd: number;
    calculateBulkRshwdMultipled?: string;
    calculateBulkRsnhwdMultipled?: string;
    wmImplementationDetailsWmUnits?: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Process Life Cycle Approach (optional in URN details response)
  process_life_cycle_approach?: {
    _id: string;
    processLifeCycleApproachId: number;
    vendorId: string;
    urnNo: string;
    lifeCycleAssesmentReports: number;
    lifeCycleImplementationDetails?: string;
    lifeCycleImplementationDocuments: number;
    processLifeCycleApproachStatus: number;
    createdDate: string;
    updatedDate: string;
  };
  process_life_cycle_approach_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'life_cycle_assessment_reports' or 'life_cycle_implementation_documents'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Process Product Stewardship (optional in URN details response)
  process_product_stewardship?: {
    _id: string;
    processProductStewardshipId: number;
    vendorId: string;
    urnNo: string;
    programmeDetails?: Array<{
      programmeDetails: string;
      numberOfPrograms: string | number;
    }>;
    qualityManagementDetails?: string;
    eprImplementedDetails?: string;
    eprGreenPackagingDetails?: string;
    productStewardshipStatus: number;
    createdDate: string;
    updatedDate: string;
  };
  process_product_stewardship_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'sea_supporting_documents', 'qm_supporting_documents', or 'epr_supporting_documents'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Process Innovation (optional in URN details response)
  process_innovation?: {
    _id: string;
    processInnovationId: number;
    vendorId: string;
    urnNo: string;
    innovationImplementationDetails?: string;
    innovationImplementationDocuments: number;
    processInnovationStatus: number;
    createdDate: string;
    updatedDate: string;
  };
  process_innovation_documents?: Array<{
    _id: string;
    productDocumentId: number;
    vendorId: string;
    urnNo: string;
    eoiNo: string;
    documentForm: string;
    documentFormSubsection: string; // 'innovation_implementation_documents'
    formPrimaryId: number;
    documentName: string;
    documentOriginalName: string;
    documentLink: string;
    documentTag?: string;
    document_tag?: string;
    createdDate: string;
    updatedDate: string;
  }>;

  // Admin Process Comments (optional in URN details response)
  process_comments?: {
    _id: string;
    processCommentsId: number;
    urnNo: string;
    vendorId: string;
    productDesign?: string;
    productPerformance?: string;
    manfacturingProcess?: string; // API typo preserved
    wasteManagement?: string;
    lifeCycleApproach?: string;
    productStewardship?: string;
    productInnovation?: string;
    rawMaterials31?: string;
    rawMaterials32?: string;
    rawMaterials33?: string;
    rawMaterials34?: string;
    rawMaterials35?: string;
    rawMaterials36?: string;
    rawMaterials37?: string;
    rawMaterials38?: string;
    rawMaterials39?: string;
    rawMaterials310?: string;
    rawMaterials311?: string;
    rawMaterials312?: string;
    rawMaterials313?: string;
    rawMaterials314?: string;
    rawMaterials315?: string;
    updatedDate?: string;
    [key: string]: any;
  };
}

export interface UrnDetailsResult {
  item: UrnProductDetailsResponseItem | null;
  visibleRawMaterialSteps?: number[];
}

export interface EOIListOptions {
  search?: string;
  /** Single EOI productStatus filter (prefer productStatus). */
  status?: number;
  productStatus?: number;
  /** Comma-separated or array — e.g. `0,1` for pending + submitted. */
  productStatusList?: number[];
  sort?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  /** Plant geography filters — sent as query params on GET /product-registration/list */
  countryId?: string;
  state?: string;
  city?: string;
}

export type EOIListFilterOptionsResult = {
  countries: Country[];
};

export interface CertifiedProductListOptions {
  search?: string;
  /** When true, requests active certified (2) and expired certified (4). */
  includeExpired?: boolean;
  sort?: 'asc' | 'desc';
}

export interface RenewListUrnGroup {
  urn: string;
  createdDate: string;
  createdDateIso: string;
  status: UrnStatusLabel;
  totalEoi: number;
  eois: RenewProduct[];
  urnStatus?: number;
  urn_status?: number;
  productRenewStatus?: number;
  product_renew_status?: number;
}

export interface RenewListResult {
  urns: RenewListUrnGroup[];
  products: RenewProduct[];
  grouped: boolean;
}

export interface RenewProduct {
  product_id?: number;
  _id?: string;
  eoi_no?: string;
  eoiNo?: string;
  urn_no?: string;
  urnNo?: string;
  product_name?: string;
  productName?: string;
  category_name?: string;
  categoryName?: string;
  validtill_date?: string;
  validTillDate?: string;
  product_status?: number;
  status?: number;
  created_date?: string;
  createdAt?: string;
  addedOn?: string;
  hpUnits?: number;
  plantCount?: number;
  plant_count?: number;
  unit_count?: number;
  unitCount?: number;
  manufacturingUnits?: number;
  mfUnits?: number;
  plants?: any[];
  productDetails?: string;
  description?: string;
  category?: {
    _id: string;
    categoryName?: string;
    name?: string;
    category_name?: string;
  };
  [key: string]: any;
}

export interface UpdateUrnStatusDto {
  urnNo: string;
  updateStatusType: 'urn_status' | 'product_status';
  updateStatusTo: number;
  productStatus?: 0 | 1 | 2 | 3 | 4;
}

export type VendorCertifiedProductPatchParams = {
  productName?: string;
  productDetails?: string;
  productImage?: File | null;
};

function parseEOIListFilterOptionsResponse(raw: unknown): EOIListFilterOptionsResult {
  const root = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const data =
    root.data != null && typeof root.data === 'object' && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;
  const rows = data.countries;
  if (!Array.isArray(rows)) return { countries: [] };

  const countries: Country[] = [];
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const id = String(r._id ?? r.id ?? r.countryId ?? r.country_id ?? '').trim();
    const name = String(r.name ?? r.countryName ?? r.country_name ?? r.label ?? '').trim();
    if (!id || !name) continue;
    countries.push({ _id: id, name, code: r.code != null ? String(r.code) : undefined });
  }
  return { countries };
}

export const eoiService = {
  /**
   * Filter dropdown options for EOI / product registration list.
   * GET /product-registration/list/filter-options
   */
  getEOIListFilterOptions: async (): Promise<EOIListFilterOptionsResult> => {
    const response = await api.get('/product-registration/list/filter-options');
    return parseEOIListFilterOptionsResponse(response);
  },

  /**
   * Get EOI list (product listing) with pagination.
   * GET /product-registration/list?page=&limit=&productStatus=&productStatusList=&search=&countryId=&state=&city=
   * Filters EOI `productStatus` (0–4), not URN `urnStatus`. Grouped response: flatten `eois[]`.
   */
  getEOIList: async (
    page: number = 1,
    limit: number = 10,
    options?: EOIListOptions
  ): Promise<EOIListResult> => {
    let url = `/product-registration/list?page=${page}&limit=${limit}`;

    if (options?.search) {
      url += `&search=${encodeURIComponent(options.search)}`;
    }
    if (options?.productStatusList && options.productStatusList.length > 0) {
      url += `&productStatusList=${options.productStatusList.join(',')}`;
    } else {
      const singleStatus = options?.productStatus ?? options?.status;
      if (singleStatus !== undefined && singleStatus !== null) {
        url += `&productStatus=${singleStatus}`;
      }
    }
    if (options?.sort) {
      url += `&sort=${encodeURIComponent(options.sort)}`;
    }
    if (options?.countryId?.trim()) {
      const countryId = options.countryId.trim();
      // Mirror snake_case query keys for backends that only bind one naming convention.
      url += `&countryId=${encodeURIComponent(countryId)}`;
      url += `&country_id=${encodeURIComponent(countryId)}`;
    }
    if (options?.state?.trim()) {
      const state = options.state.trim();
      url += `&state=${encodeURIComponent(state)}`;
      url += `&state_name=${encodeURIComponent(state)}`;
    }
    if (options?.city?.trim()) {
      const city = options.city.trim();
      url += `&city=${encodeURIComponent(city)}`;
      url += `&city_name=${encodeURIComponent(city)}`;
    }

    const response = (await api.get(url)) as Record<string, unknown>;

    if (response?.success === false) {
      throw new Error(String(response.message || 'Failed to load products'));
    }

    let products: EOIProduct[] = [];
    let urns: EOIListUrnGroup[] = [];
    let grouped = false;
    let pagination: PaginationInfo = {
      page,
      limit,
      totalCount: 0,
      totalPages: 1,
    };

    let paginationApplied = false;
    const applyPagination = (...sources: (Record<string, unknown> | undefined)[]) => {
      for (const src of sources) {
        const parsed = readListPagination(src, page, limit);
        if (parsed) {
          pagination = parsed;
          paginationApplied = true;
          return;
        }
      }
    };

    let rawItems: unknown[] = [];
    const dataBlock =
      response?.data && typeof response.data === 'object' && !Array.isArray(response.data)
        ? (response.data as Record<string, unknown>)
        : undefined;

    if (dataBlock?.data && Array.isArray(dataBlock.data)) {
      rawItems = dataBlock.data;
      applyPagination(
        dataBlock.pagination as Record<string, unknown> | undefined,
        dataBlock
      );
    } else if (response?.data && Array.isArray(response.data)) {
      rawItems = response.data;
      applyPagination(response);
    } else if (Array.isArray(response)) {
      rawItems = response;
    } else if (response?.products && Array.isArray(response.products)) {
      rawItems = response.products;
      applyPagination(response.pagination as Record<string, unknown> | undefined, response);
    }

    if (rawItems.length > 0 && isUrnGroupedListItem(rawItems[0])) {
      grouped = true;
      urns = rawItems.filter(isUrnGroupedListItem).map(mapApiUrnToGroup);
      if (options?.sort === 'asc') {
        urns = urns.map((group) => ({
          ...group,
          eois: sortEoiProductsAscending(group.eois),
        }));
      }
      products = urns.flatMap((u) => u.eois);
    } else {
      products = rawItems as EOIProduct[];
      urns = [];
    }

    if (!paginationApplied && products.length > 0 && pagination.totalCount === 0) {
      pagination = { ...pagination, totalCount: products.length, totalPages: 1 };
    }

    return { urns, products, pagination, grouped };
  },

  /**
   * Certified products list (vendor panel).
   * GET /product-registration/list?productStatus=2 (active) or productStatusList=2,4 (+ expired).
   */
  getCertifiedProductList: async (
    page: number = 1,
    limit: number = 10,
    options?: CertifiedProductListOptions
  ): Promise<EOIListResult> => {
    const trimmed = options?.search?.trim();
    return eoiService.getEOIList(page, limit, {
      ...(options?.includeExpired
        ? { productStatusList: [2, 4] }
        : { productStatus: 2 }),
      search: trimmed || undefined,
      ...(options?.sort ? { sort: options.sort } : {}),
    });
  },

  /**
   * Get URN details for Quick View (product, category, plants, payments, etc.)
   * API endpoint: GET /products/details/{urn}
   */
  getUrnDetails: async (urn: string, signal?: AbortSignal): Promise<UrnDetailsResult> => {
    const response = await api.get(`/products/details/${encodeURIComponent(urn)}`, { signal });

    const dedupeByIdentity = (arr: any[]) => {
      const seen = new Set<string>();
      const out: any[] = [];
      arr.forEach((entry) => {
        const key = String(
          entry?._id ??
            entry?.id ??
            entry?.productDocumentId ??
            entry?.productPlantId ??
            entry?.paymentId ??
            entry?.productId ??
            JSON.stringify(entry)
        );
        if (seen.has(key)) return;
        seen.add(key);
        out.push(entry);
      });
      return out;
    };

    const mergeMissingObjectFields = (base: any, incoming: any) => {
      if (!base || typeof base !== 'object') return incoming;
      if (!incoming || typeof incoming !== 'object') return base;
      const merged = { ...base };
      Object.entries(incoming).forEach(([k, v]) => {
        const current = (merged as any)[k];
        const isCurrentMissing =
          current === undefined || current === null || (typeof current === 'string' && current.trim() === '');
        if (isCurrentMissing && v !== undefined && v !== null && !(typeof v === 'string' && v.trim() === '')) {
          (merged as any)[k] = v;
        }
      });
      return merged;
    };

    let item: UrnProductDetailsResponseItem | null = null;
    let rawItems: any[] = [];

    if (response?.data && Array.isArray(response.data) && response.data.length > 0) {
      rawItems = response.data;
    } else if (
      response?.data &&
      typeof response.data === 'object' &&
      !Array.isArray(response.data)
    ) {
      item = response.data as UrnProductDetailsResponseItem;
    } else if (Array.isArray(response) && response.length > 0) {
      rawItems = response;
    } else if (response && typeof response === 'object' && !Array.isArray(response)) {
      const root = response as Record<string, unknown>;
      if (root.product_details || root.siteVisits || root.site_visits || root.payments) {
        item = response as UrnProductDetailsResponseItem;
      }
    }

    if (!item && rawItems.length === 1) {
      item = rawItems[0] as UrnProductDetailsResponseItem;
    } else if (!item && rawItems.length > 1) {
      const merged: any = { ...rawItems[0] };
      rawItems.slice(1).forEach((entry) => {
        Object.entries(entry || {}).forEach(([key, value]) => {
          if (Array.isArray(value)) {
            const current = Array.isArray(merged[key]) ? merged[key] : [];
            const combined = [...current, ...value];
            if (key === 'process_mp_manufacturing_units' || key === 'process_wm_manufacturing_units') {
              merged[key] = dedupeManufacturingUnits(combined);
              return;
            }
            merged[key] = dedupeByIdentity(combined);
            return;
          }
          if (
            value &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            merged[key] &&
            typeof merged[key] === 'object' &&
            !Array.isArray(merged[key])
          ) {
            merged[key] = mergeMissingObjectFields(merged[key], value);
            return;
          }
          if (
            merged[key] === undefined ||
            merged[key] === null ||
            (typeof merged[key] === 'string' && merged[key].trim() === '')
          ) {
            merged[key] = value;
          }
        });
      });

      merged.product_details_list = rawItems
        .map((entry) => entry?.product_details)
        .filter(Boolean);

      item = merged as UrnProductDetailsResponseItem;
    }

    if (item?.process_mp_manufacturing_units?.length) {
      item.process_mp_manufacturing_units = dedupeManufacturingUnits(
        item.process_mp_manufacturing_units
      );
    }
    if (item?.process_wm_manufacturing_units?.length) {
      item.process_wm_manufacturing_units = dedupeManufacturingUnits(item.process_wm_manufacturing_units);
    }

    const visibleRawMaterialSteps = extractVisibleRawMaterialStepsFromUrnDetailsResponse(response);
    if (item && visibleRawMaterialSteps.length > 0) {
      (item as UrnProductDetailsResponseItem & { visibleRawMaterialSteps?: number[] }).visibleRawMaterialSteps =
        visibleRawMaterialSteps;
    }

    return { item, visibleRawMaterialSteps };
  },

  /**
   * Vendor Save & Next guidance after admin resend (urnStatus 5 or 16).
   * API endpoint: GET /products/urn-tab-review/:urn_no
   */
  getVendorUrnTabReviewGuidance: async (
    urn: string,
    options?: { renewalCycleId?: string | null },
  ) => {
    const cycleId = options?.renewalCycleId?.trim();
    const response = await api.get(
      `/products/urn-tab-review/${encodeURIComponent(urn)}`,
      cycleId ? { params: { renewalCycleId: cycleId } } : undefined,
    );
    return response;
  },

  /**
   * Update URN status
   * API endpoint: PATCH /products/urn-status
   */
  updateUrnStatus: async (payload: UpdateUrnStatusDto) => {
    return api.patch('/products/urn-status', payload);
  },

  /**
   * Vendor-certified product inline edit.
   * API endpoint: PATCH /products/certified/:productId (multipart/form-data)
   */
  patchCertifiedProduct: async (
    productId: string,
    payload: VendorCertifiedProductPatchParams
  ): Promise<{ success?: boolean; message?: string; data?: EOIProduct }> => {
    const id = String(productId || '').trim();
    if (!id) {
      throw new Error('Product id is required');
    }
    const formData = new FormData();
    if (payload.productName != null && String(payload.productName).trim() !== '') {
      formData.append('productName', String(payload.productName).trim());
    }
    if (payload.productDetails != null && String(payload.productDetails).trim() !== '') {
      formData.append('productDetails', String(payload.productDetails).trim());
    }
    if (payload.productImage) {
      formData.append('productImage', payload.productImage);
    }
    if ([...formData.keys()].length === 0) {
      throw new Error('At least one field must be provided for update');
    }
    return api.patch(`/products/certified/${encodeURIComponent(id)}`, formData);
  },

  /**
   * Get products eligible for renewal
   * API endpoint: GET /products/renew-list
   * Preferred grouped shape: data[] with { urnNo, eois: [...] }
   * Fallback: flat EOI rows grouped client-side by urnNo
   */
  getRenewList: async (): Promise<RenewListResult> => {
    const response = await api.get('/products/renew-list');
    const root = response?.data;
    const payload =
      root && typeof root === 'object' && !Array.isArray(root)
        ? (root as Record<string, unknown>)
        : {};
    const rows = Array.isArray(payload.data)
      ? (payload.data as unknown[])
      : Array.isArray(root)
        ? (root as unknown[])
        : Array.isArray(response)
          ? (response as unknown[])
          : [];

    if (rows.length > 0 && isUrnGroupedListItem(rows[0])) {
      const urns = rows
        .filter((item): item is ApiUrnListItem => isUrnGroupedListItem(item))
        .map((item) => mapApiUrnToGroup(item));
      return sanitizeRenewListResult({ urns, products: [], grouped: true });
    }

    const products = (rows as RenewProduct[]).filter((p) =>
      isRenewEligibleProduct(p as Record<string, unknown>)
    );
    const urns = groupRenewProductsByUrn(products);
    return sanitizeRenewListResult({ urns, products, grouped: false });
  },
};

function sanitizeRenewListResult(result: RenewListResult): RenewListResult {
  const urns = result.urns
    .map((group) => {
      const eois = (group.eois ?? []).filter((p) =>
        isRenewEligibleProduct(p as Record<string, unknown>)
      );
      return { ...group, eois, totalEoi: eois.length };
    })
    .filter((group) => group.eois.length > 0);
  const products = urns.flatMap((u) => u.eois) as RenewProduct[];
  return { urns, products, grouped: result.grouped };
}

function groupRenewProductsByUrn(products: RenewProduct[]): RenewListUrnGroup[] {
  const byUrn = new Map<string, RenewProduct[]>();
  for (const p of products) {
    const urn = String(p.urn_no ?? p.urnNo ?? p.urnNumber ?? '').trim() || '—';
    const list = byUrn.get(urn) ?? [];
    list.push({ ...p, urnNo: p.urnNo || urn });
    byUrn.set(urn, list);
  }
  return Array.from(byUrn.entries()).map(([urn, eois]) => {
    const created = String(eois[0]?.created_date ?? eois[0]?.createdAt ?? eois[0]?.addedOn ?? '');
    const urnStatusRaw = eois[0]?.urn_status ?? eois[0]?.urnStatus;
    return {
      urn,
      createdDate: formatUrnListDate(created),
      createdDateIso: created,
      status: normalizeVendorUrnListStatusFromApi(urnStatusRaw, eois),
      totalEoi: eois.length,
      eois,
      urnStatus: typeof urnStatusRaw === 'number' ? urnStatusRaw : Number(urnStatusRaw) || undefined,
    };
  });
}
