'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { eoiService, EOIListResult, PaginationInfo } from '@/services/product.service';
import { vendorService } from '@/services/vendor.service';
import { AlertTriangle, CheckCircle2, Layers, Package } from 'lucide-react';
import { UploadZoneShell } from '@/components/ds/upload-zone';
import toast from 'react-hot-toast';
import ActionBar from '@/components/eoi-list/ActionBar';
import VendorCertifiedProductsHierarchy from '@/components/certified-products/VendorCertifiedProductsHierarchy';
import { CertificatePlantDownloadModal } from '@/components/certified-products/CertificatePlantDownloadModal';
import CertifiedFilterPanel from '@/components/certified-products/CertifiedFilterPanel';
import { PageBanner, PageLayout } from '@/components/ds';
import { PortalPagination } from '@/components/portal/portal-pagination';
import { portalListSummary } from '@/components/portal/portal-table';
import RightDrawer from '@/components/ui/RightDrawer';
import { publicPath, vendorRoute } from '@/lib/publicPath';
import { resolveVendorMediaUrl } from '@/lib/vendorProfile';
import { vendorUrnKey } from '@/lib/vendorEoiHierarchyUtils';
import { getVendorProfileFormValues } from '@/lib/vendorProfile';
import {
  buildCertifiedManufacturersFromList,
  type CertifiedHierarchyEoi,
} from '@/lib/vendorCertifiedProductsHierarchy';
import type { EOIProduct } from '@/services/product.service';
import {
  applyProductNameLiveInput,
  getProductNameValidationError,
  normalizeProductNameForSubmit,
  sanitizeProductNameInput,
} from '@/lib/productNameValidation';
import {
  collectCertifiedProductNameEntriesFromList,
  getProductNameDuplicateError,
  isApiProductNameDuplicateMessage,
  PRODUCT_NAME_ALREADY_EXISTS_MESSAGE,
  type CertifiedProductNameEntry,
} from '@/lib/certifiedProductNameUniqueness';
import { ProductNameDisplay } from '@/components/ui/ProductNameDisplay';
import {
  getProductDescriptionValidationError,
  normalizeProductDescriptionForSubmit,
} from '@/lib/productDescriptionValidation';
import {
  type CertificateDownloadTemplateParams,
  type CertificatePlantOption,
  downloadCertificateForPlantOption,
  downloadVendorEoiCertificate,
  formatCertificateDownloadErrorAsync,
  resolveCertificatePlantsForEoi,
} from '@/lib/vendorCertifiedCertificateDownload';
import {
  formatCertificateValidDate,
  getCertifiedProductDetails,
  getCertifiedProductDetailsFromUrnItem,
  getCertifiedProductMongoId,
} from '@/lib/vendorCertifiedProducts';
import { submitProductNameChangeRequest } from '@/lib/vendorRequestsApi';
import {
  CERTIFIED_PRODUCT_IMAGE_ACCEPT,
  CERTIFIED_PRODUCT_IMAGE_DIMENSION_LABEL,
  getCertifiedProductImagePresenceError,
  validateCertifiedProductImageFile,
} from '@/lib/certifiedProductImageValidation';
import { downloadCertifiedProductsExportXlsx } from '@/lib/vendorCertifiedProductsExport';
import { cn } from '@/lib/cn';
import { ds } from '@/lib/design-system/tokens';
import { motion } from '@/lib/motion';

const ITEMS_PER_PAGE = 10;
const GREENPRO_FALLBACK_IMAGE = publicPath('/logo.png');

function resolveCertifiedProductImageUrl(product: EOIProduct): string | null {
  const row = product as Record<string, unknown>;
  return (
    resolveVendorMediaUrl(product.productImage ?? row.product_image ?? row.image) || null
  );
}

function getEoiNo(p: EOIProduct): string {
  return p.eoiNo || p.eoiNumber || '—';
}

function getCategoryName(p: EOIProduct): string {
  if (p.category?.categoryName) return p.category.categoryName;
  if (p.category?.name) return p.category.name;
  if (p.categoryName) return p.categoryName;
  return '—';
}

function getManufacturingUnits(p: EOIProduct): number {
  if (p.hpUnits != null) return Number(p.hpUnits);
  if (Array.isArray(p.plants)) return p.plants.length;
  if (p.manufacturingUnits != null) return Number(p.manufacturingUnits);
  if (p.mfUnits != null) return Number(p.mfUnits);
  return 0;
}

function getCertificateValidDateRaw(p: EOIProduct): string {
  return String(
    p.validDate ?? p.validtillDate ?? p.validTillDate ?? p.validTill ?? p.valid_till_date ?? ''
  ).trim();
}

function buildCertificateTemplateParams(
  eoi: CertifiedHierarchyEoi,
  vendorName: string
): CertificateDownloadTemplateParams {
  const raw = eoi.raw;
  const validRaw = getCertificateValidDateRaw(raw);
  return {
    productName: String(eoi.productName || raw.productName || '').trim() || undefined,
    eoiNo: String(eoi.eoiNumber || raw.eoiNo || raw.eoiNumber || '').trim() || undefined,
    manufacturerName:
      String(raw.manufacturerName || raw.clientName || vendorName || '').trim() || undefined,
    validDate: validRaw ? formatCertificateValidDate(validRaw) : undefined,
  };
}

export default function CertifiedProductsPage() {
  const router = useRouter();
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [listResult, setListResult] = useState<EOIListResult | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: ITEMS_PER_PAGE,
    totalCount: 0,
    totalPages: 1,
  });
  const [vendorName, setVendorName] = useState('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [expandedUrnKey, setExpandedUrnKey] = useState<string | null>(null);
  const [eoiSearch, setEoiSearch] = useState<Record<string, string>>({});
  const [eoiPages, setEoiPages] = useState<Record<string, number>>({});
  const [viewEoi, setViewEoi] = useState<(CertifiedHierarchyEoi & { urn: string }) | null>(null);
  const [viewProductDescription, setViewProductDescription] = useState('');
  const [viewDescriptionLoading, setViewDescriptionLoading] = useState(false);
  const [editEoi, setEditEoi] = useState<(CertifiedHierarchyEoi & { urn: string }) | null>(null);
  const [editProductName, setEditProductName] = useState('');
  const [editProductDescription, setEditProductDescription] = useState('');
  const [editDescriptionLoading, setEditDescriptionLoading] = useState(false);
  const [editProductImage, setEditProductImage] = useState<File | null>(null);
  const [editImageError, setEditImageError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [nameChangeRequestEoi, setNameChangeRequestEoi] = useState<
    (CertifiedHierarchyEoi & { urn: string }) | null
  >(null);
  const [requestedProductName, setRequestedProductName] = useState('');
  const [nameChangeReason, setNameChangeReason] = useState('');
  const [nameChangeFieldErrors, setNameChangeFieldErrors] = useState<{
    newName?: string;
    reason?: string;
  }>({});
  const [certifiedProductNamesForUniqueness, setCertifiedProductNamesForUniqueness] = useState<
    CertifiedProductNameEntry[]
  >([]);
  const [isSubmittingNameChange, setIsSubmittingNameChange] = useState(false);
  const [downloadingEoiId, setDownloadingEoiId] = useState<string | null>(null);
  const [certificateDownloadTarget, setCertificateDownloadTarget] = useState<
    (CertifiedHierarchyEoi & { urn: string }) | null
  >(null);
  const [certificateDownloadPlants, setCertificateDownloadPlants] = useState<CertificatePlantOption[]>(
    [],
  );
  const [certificateDownloadPlantsLoading, setCertificateDownloadPlantsLoading] = useState(false);
  const [certificateDownloadPlantsError, setCertificateDownloadPlantsError] = useState<string | null>(
    null,
  );
  const [downloadingCertificatePlantKey, setDownloadingCertificatePlantKey] = useState<string | null>(
    null,
  );
  const [downloadingAllCertificates, setDownloadingAllCertificates] = useState(false);
  const [passportText, setPassportText] = useState('');
  const [passportLoading, setPassportLoading] = useState(false);
  const [passportError, setPassportError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const editImageInputRef = useRef<HTMLInputElement>(null);

  const editProductImageObjectUrl = useMemo(() => {
    if (!editProductImage) return null;
    try {
      return URL.createObjectURL(editProductImage);
    } catch {
      return null;
    }
  }, [editProductImage]);

  useEffect(() => {
    return () => {
      if (editProductImageObjectUrl) URL.revokeObjectURL(editProductImageObjectUrl);
    };
  }, [editProductImageObjectUrl]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const profileRes = await vendorService.getProfile();
        if (cancelled) return;
        const values = getVendorProfileFormValues(profileRes);
        setVendorName(values.companyName?.trim() || '');
      } catch {
        /* optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchCertifiedProducts = useCallback(async (page: number, limit: number, searchTerm: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setListLoading(true);
      setListError(null);
      const result = await eoiService.getCertifiedProductList(page, limit, {
        search: searchTerm || undefined,
        sort: 'desc',
      });
      if (controller.signal.aborted) return;

      setListResult(result);
      setPagination(result.pagination);
    } catch (error: unknown) {
      if (controller.signal.aborted) return;
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      const message =
        err.response?.data?.message || err.message || 'Failed to load certified products';
      setListError(message);
      setListResult(null);
      setPagination({ page: 1, limit, totalCount: 0, totalPages: 1 });
      toast.error(message);
    } finally {
      if (!controller.signal.aborted) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCertifiedProducts(currentPage, ITEMS_PER_PAGE, search);
  }, [currentPage, search, fetchCertifiedProducts]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const appliedCertifiedFilters = useMemo(
    () => ({ dateFrom: fromDate, dateTo: toDate }),
    [fromDate, toDate]
  );

  const activeFilterCount = (fromDate ? 1 : 0) + (toDate ? 1 : 0);

  const handleClearCertifiedFilters = () => {
    setFromDate('');
    setToDate('');
  };

  const manufacturers = useMemo(
    () => (listResult ? buildCertifiedManufacturersFromList(listResult, vendorName) : []),
    [listResult, vendorName]
  );

  const certifiedUrns = useMemo(() => manufacturers[0]?.urns ?? [], [manufacturers]);
  const displayManufacturerName = manufacturers[0]?.name ?? vendorName;

  const total = pagination.totalCount ?? 0;
  const totalPages = Math.max(1, pagination.totalPages || 1);
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const pageItemCount = certifiedUrns.length;
  const filtersActive = Boolean(fromDate || toDate);

  const bannerStats = useMemo(() => {
    const totalBatches = pagination.totalCount || certifiedUrns.length;
    const activeBatches = certifiedUrns.filter((u) => u.status === 'Active').length;
    const totalProducts =
      manufacturers[0]?.totalEois ??
      certifiedUrns.reduce((sum, u) => sum + (u.totalEoi || u.eois.length), 0);
    const expiringCount = certifiedUrns.reduce(
      (sum, u) => sum + u.eois.filter((e) => e.status === 'Expired').length,
      0
    );
    return { totalBatches, activeBatches, totalProducts, expiringCount };
  }, [certifiedUrns, manufacturers, pagination.totalCount]);

  const toggleUrn = useCallback((urn: string) => {
    const key = vendorUrnKey(urn);
    setExpandedUrnKey((prev) => (prev === key ? null : key));
  }, []);

  const navigateToUrnDetails = useCallback(
    (urn: string) => {
      const trimmed = urn.trim();
      if (!trimmed || trimmed === '—') {
        toast.error('URN is missing for this row.');
        return;
      }
      router.push(
        vendorRoute(`/urn-details/${encodeURIComponent(trimmed)}?from=certified-products`)
      );
    },
    [router]
  );

  const closeCertificateDownloadModal = useCallback(() => {
    if (downloadingCertificatePlantKey || downloadingAllCertificates) return;
    setCertificateDownloadTarget(null);
    setCertificateDownloadPlants([]);
    setCertificateDownloadPlantsError(null);
    setDownloadingEoiId(null);
  }, [downloadingAllCertificates, downloadingCertificatePlantKey]);

  const openCertificateDownloadModal = useCallback(
    (eoi: CertifiedHierarchyEoi, urn: string) => {
      const productId = getCertifiedProductMongoId(eoi.raw);
      if (!productId) {
        toast.error('Product id is missing for this certified row.');
        return;
      }
      setCertificateDownloadTarget({ ...eoi, urn });
      setCertificateDownloadPlants([]);
      setCertificateDownloadPlantsError(null);
      setCertificateDownloadPlantsLoading(true);
      setDownloadingEoiId(eoi.id);
    },
    [],
  );

  useEffect(() => {
    if (!certificateDownloadTarget) return;

    let cancelled = false;
    void (async () => {
      try {
        const plants = await resolveCertificatePlantsForEoi(
          certificateDownloadTarget.raw,
          certificateDownloadTarget.eoiNumber,
          certificateDownloadTarget.urn,
          (urnNo) => eoiService.getUrnDetails(urnNo),
        );
        if (cancelled) return;
        setCertificateDownloadPlants(plants);
        setCertificateDownloadPlantsError(null);
      } catch (error) {
        if (cancelled) return;
        setCertificateDownloadPlants([]);
        setCertificateDownloadPlantsError(
          error instanceof Error ? error.message : 'Failed to load manufacturing plants.',
        );
      } finally {
        if (!cancelled) setCertificateDownloadPlantsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [certificateDownloadTarget]);

  const handleDownloadPlantCertificate = useCallback(
    async (plant: CertificatePlantOption) => {
      if (!certificateDownloadTarget) return;
      const productId = getCertifiedProductMongoId(certificateDownloadTarget.raw);
      if (!productId) {
        toast.error('Product id is missing for this certified row.');
        return;
      }

      const templateParams = buildCertificateTemplateParams(certificateDownloadTarget, vendorName);
      setDownloadingCertificatePlantKey(plant.plantId);
      try {
        await downloadCertificateForPlantOption(productId, plant, templateParams);
        toast.success(`Certificate downloaded for ${plant.plantName}`);
      } catch (error) {
        toast.error(await formatCertificateDownloadErrorAsync(error));
      } finally {
        setDownloadingCertificatePlantKey(null);
      }
    },
    [certificateDownloadTarget, vendorName],
  );

  const handleDownloadAllPlantCertificates = useCallback(async () => {
    if (!certificateDownloadTarget) return;
    const productId = getCertifiedProductMongoId(certificateDownloadTarget.raw);
    if (!productId) {
      toast.error('Product id is missing for this certified row.');
      return;
    }

    const templateParams = buildCertificateTemplateParams(certificateDownloadTarget, vendorName);
    const locations = certificateDownloadPlants
      .map((plant) => plant.location.trim())
      .filter(Boolean);

    setDownloadingAllCertificates(true);
    try {
      await downloadVendorEoiCertificate(productId, templateParams, { locations });
      const count = Math.max(locations.length, certificateDownloadPlants.length);
      toast.success(
        count > 1
          ? `${count} plant certificates downloaded for ${certificateDownloadTarget.eoiNumber}`
          : `Certificate downloaded for ${certificateDownloadTarget.eoiNumber}`,
      );
      closeCertificateDownloadModal();
    } catch (error) {
      toast.error(await formatCertificateDownloadErrorAsync(error));
    } finally {
      setDownloadingAllCertificates(false);
    }
  }, [
    certificateDownloadPlants,
    certificateDownloadTarget,
    closeCertificateDownloadModal,
    vendorName,
  ]);

  const handleDownloadEoiCertificate = useCallback(
    (eoi: CertifiedHierarchyEoi, urn: string) => {
      openCertificateDownloadModal(eoi, urn);
    },
    [openCertificateDownloadModal],
  );

  useEffect(() => {
    if (!editEoi) {
      setEditProductDescription('');
      setEditDescriptionLoading(false);
      return;
    }

    setEditProductName(editEoi.productName || '');
    setEditProductImage(null);
    setEditImageError('');
    if (editImageInputRef.current) editImageInputRef.current.value = '';

    const fromList =
      getCertifiedProductDetails(editEoi.raw) || String(editEoi.productDetails ?? '').trim();
    if (fromList) {
      setEditProductDescription(fromList);
      setEditDescriptionLoading(false);
      return;
    }

    const urn = String(editEoi.urn ?? '').trim();
    if (!urn) {
      setEditProductDescription('');
      setEditDescriptionLoading(false);
      return;
    }

    let cancelled = false;
    setEditDescriptionLoading(true);
    setEditProductDescription('');
    void (async () => {
      try {
        const { item } = await eoiService.getUrnDetails(urn);
        if (cancelled) return;
        const desc = getCertifiedProductDetailsFromUrnItem(item, editEoi.eoiNumber);
        setEditProductDescription(desc);
      } catch {
        if (!cancelled) setEditProductDescription('');
      } finally {
        if (!cancelled) setEditDescriptionLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [editEoi]);

  const handleEditImageChange = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    if (editImageInputRef.current) editImageInputRef.current.value = '';
    if (!picked) {
      setEditProductImage(null);
      setEditImageError('');
      return;
    }

    const imageErr = await validateCertifiedProductImageFile(picked);
    if (imageErr) {
      setEditProductImage(null);
      setEditImageError(imageErr);
      toast.error(imageErr);
      return;
    }

    setEditProductImage(picked);
    setEditImageError('');
  }, []);

  useEffect(() => {
    if (!nameChangeRequestEoi) return;
    setRequestedProductName('');
    setNameChangeReason('');
  }, [nameChangeRequestEoi]);

  useEffect(() => {
    let cancelled = false;
    if (!viewEoi) {
      setViewProductDescription('');
      setViewDescriptionLoading(false);
      return () => {
        cancelled = true;
      };
    }

    const fromList =
      getCertifiedProductDetails(viewEoi.raw) || String(viewEoi.productDetails ?? '').trim();
    if (fromList) {
      setViewProductDescription(fromList);
      setViewDescriptionLoading(false);
      return () => {
        cancelled = true;
      };
    }

    const urn = String(viewEoi.urn ?? '').trim();
    if (!urn) {
      setViewProductDescription('');
      setViewDescriptionLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setViewDescriptionLoading(true);
    setViewProductDescription('');
    void (async () => {
      try {
        const { item } = await eoiService.getUrnDetails(urn);
        if (cancelled) return;
        const desc = getCertifiedProductDetailsFromUrnItem(item, viewEoi.eoiNumber);
        setViewProductDescription(desc);
      } catch {
        if (!cancelled) setViewProductDescription('');
      } finally {
        if (!cancelled) setViewDescriptionLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [viewEoi]);

  useEffect(() => {
    if (!nameChangeRequestEoi) {
      setNameChangeFieldErrors({});
      return;
    }
    setNameChangeFieldErrors({});
    setRequestedProductName('');
    setNameChangeReason('');

    let cancelled = false;
    void (async () => {
      try {
        const result = await eoiService.getCertifiedProductList(1, 500, {
          sort: 'desc',
        });
        if (cancelled) return;
        setCertifiedProductNamesForUniqueness(collectCertifiedProductNameEntriesFromList(result));
      } catch {
        if (cancelled) return;
        setCertifiedProductNamesForUniqueness(collectCertifiedProductNameEntriesFromList(listResult));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [nameChangeRequestEoi, listResult]);

  const handleSubmitNameChangeRequest = useCallback(async () => {
    if (!nameChangeRequestEoi) return;
    const currentName = String(nameChangeRequestEoi.productName || '').trim();
    const sanitizedName = sanitizeProductNameInput(requestedProductName).trim();
    const nextName = normalizeProductNameForSubmit(requestedProductName);
    const reason = nameChangeReason.trim();
    const productId = getCertifiedProductMongoId(nameChangeRequestEoi.raw);
    const urnNo = String(nameChangeRequestEoi.urn || '').trim() || undefined;
    const eoiNo = String(nameChangeRequestEoi.eoiNumber || '').trim() || undefined;

    const fieldErrors: { newName?: string; reason?: string } = {};
    const nameFormatError = getProductNameValidationError(requestedProductName.trim() ? nextName : '');
    if (!requestedProductName.trim()) {
      fieldErrors.newName = 'New product name is required.';
    } else if (nameFormatError) {
      fieldErrors.newName = nameFormatError;
    } else if (sanitizedName === currentName) {
      fieldErrors.newName = 'New product name must be different from current name.';
    } else {
      const duplicateError = getProductNameDuplicateError(
        sanitizedName,
        certifiedProductNamesForUniqueness,
        { excludeName: currentName, excludeProductId: productId }
      );
      if (duplicateError) fieldErrors.newName = duplicateError;
    }
    if (!reason) {
      fieldErrors.reason = 'Reason is required.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      setNameChangeFieldErrors(fieldErrors);
      return;
    }
    setNameChangeFieldErrors({});
    if (!productId) {
      toast.error('Product id is missing for this request.');
      return;
    }

    try {
      setIsSubmittingNameChange(true);
      const res = await submitProductNameChangeRequest({
        productId,
        urnNo,
        eoiNo,
        currentName,
        requestedName: nextName,
        reason,
      });
      if (res?.success === false) {
        throw new Error(res.message || 'Failed to submit name change request');
      }
      toast.success(res?.message || 'Product name change request submitted.');
      setRequestedProductName('');
      setNameChangeReason('');
      setNameChangeFieldErrors({});
      setNameChangeRequestEoi(null);
    } catch (error: any) {
      const apiMessage = String(error?.response?.data?.message || error?.message || '').trim();
      if (apiMessage && isApiProductNameDuplicateMessage(apiMessage)) {
        setNameChangeFieldErrors({ newName: PRODUCT_NAME_ALREADY_EXISTS_MESSAGE });
        return;
      }
      if (apiMessage) {
        toast.error(apiMessage);
        return;
      }
      toast.error('Failed to submit request');
    } finally {
      setIsSubmittingNameChange(false);
    }
  }, [
    certifiedProductNamesForUniqueness,
    nameChangeReason,
    nameChangeRequestEoi,
    requestedProductName,
  ]);

  const handleSaveEdit = useCallback(async () => {
    if (!editEoi) return;
    const productId = String((editEoi.raw as any)?._id || '').trim();
    if (!productId) {
      toast.error('Product id is missing for this certified row.');
      return;
    }

    const normalizedName = normalizeProductNameForSubmit(editProductName);
    const normalizedDescription = normalizeProductDescriptionForSubmit(editProductDescription);
    const nameError = getProductNameValidationError(normalizedName);
    const detailsError = getProductDescriptionValidationError(normalizedDescription);
    if (nameError) {
      toast.error(nameError);
      return;
    }
    if (detailsError) {
      toast.error(detailsError);
      return;
    }

    const existingName = String(editEoi.productName || '').trim();
    const existingDescription = String(
      getCertifiedProductDetails(editEoi.raw) || editEoi.productDetails || ''
    ).trim();
    const payload: { productName?: string; productDetails?: string; productImage?: File } = {};
    if (normalizedName !== existingName) payload.productName = normalizedName;
    if (normalizedDescription !== existingDescription) payload.productDetails = normalizedDescription;
    if (editProductImage) payload.productImage = editProductImage;

    if (!payload.productName && !payload.productDetails && !payload.productImage) {
      toast.error('No changes to update.');
      return;
    }

    try {
      setIsSavingEdit(true);
      const res = await eoiService.patchCertifiedProduct(productId, payload);
      if (res?.success === false) {
        throw new Error(res.message || 'Failed to update certified product');
      }
      toast.success(res?.message || 'Certified product updated successfully');
      setEditEoi(null);
      await fetchCertifiedProducts(currentPage, ITEMS_PER_PAGE, search);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.message || 'Failed to update certified product');
    } finally {
      setIsSavingEdit(false);
    }
  }, [editEoi, editProductDescription, editProductImage, editProductName, fetchCertifiedProducts, currentPage, search]);

  const handleExport = useCallback(async () => {
    if (total === 0) {
      toast.error('No certified products to export.');
      return;
    }

    setExportLoading(true);
    try {
      const rowCount = await downloadCertifiedProductsExportXlsx(
        vendorName,
        { search: search || undefined, sort: 'desc' },
        getManufacturingUnits
      );
      if (rowCount === 0) {
        toast.error('No certified products to export.');
        return;
      }
      toast.success('Export downloaded');
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Export failed');
    } finally {
      setExportLoading(false);
    }
  }, [search, total, vendorName]);

  const initialLoad = listLoading && !listResult && !listError;

  if (initialLoad) {
    return (
      <MainLayout>
        <PageLayout>
          <div
            className={cn(
              motion.card,
              'flex min-h-[400px] flex-col items-center justify-center overflow-hidden px-5 py-16 text-center text-sm text-muted-foreground'
            )}
          >
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
            Loading certified products…
          </div>
        </PageLayout>
      </MainLayout>
    );
  }

  const labelClass = 'block text-sm font-medium text-gray-700';
  const requiredMark = <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>;
  const fieldErrorClass = 'mt-1 text-sm font-medium text-red-600';
  const valueClass =
    'min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900';
  const valueMultilineClass =
    'min-h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 whitespace-pre-wrap break-words [overflow-wrap:anywhere]';
  const inputClass = (hasError: boolean) =>
    `min-h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:ring-1 disabled:cursor-not-allowed disabled:bg-gray-100 ${
      hasError
        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
        : 'border-gray-200 focus:border-[#15803D] focus:ring-[#15803D]/30'
    }`;

  return (
    <MainLayout>
      <PageLayout>
        <PageBanner
          title="Certified Products"
          subtitle="Expand a URN batch to browse certified products. Certification status is tracked per batch."
          breadcrumb={['Home', 'Certified Products']}
          stats={[
            {
              id: 'batches',
              label: 'URN batches',
              value: String(bannerStats.totalBatches),
              icon: Layers,
            },
            {
              id: 'products',
              label: 'Certified',
              value: String(bannerStats.totalProducts),
              icon: Package,
            },
            {
              id: 'active',
              label: 'Active',
              value: String(bannerStats.activeBatches),
              icon: CheckCircle2,
            },
            {
              id: 'expiring',
              label: 'Expiring',
              value: String(bannerStats.expiringCount),
              icon: AlertTriangle,
            },
          ]}
        />

        <div className={cn(motion.card, 'overflow-hidden')}>
          <div className={ds.table.toolbar}>
            <div className="min-w-0">
              <h2 className={ds.type.sectionTitle}>All certified products</h2>
              <p className={ds.type.caption}>
                {total} URN batch{total === 1 ? '' : 'es'}
                {filtersActive ? ' · filtered' : ''}. Expand a batch to browse products.
              </p>
            </div>

            <ActionBar
              searchValue={search}
              onSearchChange={(value) => {
                setSearch(value);
                setCurrentPage(1);
              }}
              searchPlaceholder="Search URN, EOI, or product name"
              onToggleFilters={() => setFiltersOpen((open) => !open)}
              filtersOpen={filtersOpen}
              filtersActive={filtersActive}
              activeFilterCount={activeFilterCount}
              exportDisabled={listLoading || total === 0}
              exportLoading={exportLoading}
              onExport={() => void handleExport()}
            />
          </div>

          <CertifiedFilterPanel
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            applied={appliedCertifiedFilters}
            onClear={handleClearCertifiedFilters}
            onApply={(next) => {
              setFromDate(next.dateFrom);
              setToDate(next.dateTo);
              toast('Date filters apply when supported by the list API.');
            }}
          />

          <VendorCertifiedProductsHierarchy
          urns={certifiedUrns}
          manufacturerName={displayManufacturerName}
          listLoading={listLoading}
          listError={listError}
          expandedUrnKey={expandedUrnKey}
          eoiSearch={eoiSearch}
          eoiPages={eoiPages}
          readOnly={false}
          emptyMessage="No certified products found matching your criteria."
          onToggleUrn={toggleUrn}
          onEoiSearchChange={(urnKey, value) => {
            setEoiSearch((prev) => ({ ...prev, [urnKey]: value }));
            setEoiPages((prev) => ({ ...prev, [urnKey]: 1 }));
          }}
          onEoiPageChange={(urnKey, page) => {
            setEoiPages((prev) => ({ ...prev, [urnKey]: page }));
          }}
          onNavigateUrnDetails={navigateToUrnDetails}
          onViewEoi={(eoi, urn) => setViewEoi({ ...eoi, urn })}
          onEditEoi={(eoi, urn) => setEditEoi({ ...eoi, urn })}
          onRequestNameChangeEoi={(eoi, urn) => setNameChangeRequestEoi({ ...eoi, urn })}
          downloadingEoiId={downloadingEoiId}
          onDownloadEoi={(eoi, urn) => void handleDownloadEoiCertificate(eoi, urn)}
        />

          {total > 0 ? (
            <div className={cn(ds.table.footer, 'flex-col gap-2 sm:flex-row sm:justify-between')}>
              <p className={ds.type.caption}>{portalListSummary(startIndex, pageItemCount, total)}</p>
              <PortalPagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                disabled={listLoading}
              />
            </div>
          ) : null}
        </div>
      </PageLayout>

      <RightDrawer
        open={viewEoi != null}
        title="EOI Details"
        desktopWidthPx={560}
        onClose={() => setViewEoi(null)}
      >
        {viewEoi ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className={labelClass}>Product Name</label>
              <div className={valueMultilineClass}>
                <ProductNameDisplay name={viewEoi.productName || '—'} as="div" />
              </div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>Category</label>
              <div className={valueClass}>{viewEoi.category || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>EOI Number</label>
              <div className={valueClass}>{viewEoi.eoiNumber || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>URN Number</label>
              <div className={valueClass}>{viewEoi.urn || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>Status</label>
              <div className={valueClass}>{viewEoi.status}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>Manufacturing Units</label>
              <div className={valueClass}>{String(getManufacturingUnits(viewEoi.raw))}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>Created On</label>
              <div className={valueClass}>{viewEoi.date || '—'}</div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>Product Description</label>
              <div className={valueMultilineClass}>
                {viewDescriptionLoading
                  ? 'Loading product description...'
                  : viewProductDescription || '—'}
              </div>
            </div>
            <div className="space-y-1">
              <label className={labelClass}>Passport</label>
              <div className={valueMultilineClass}>
                {passportLoading
                  ? 'Loading passport...'
                  : passportError
                    ? passportError
                    : passportText || 'Passport not available.'}
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={() => setViewEoi(null)} className={motion.btnOutline}>
                Close
              </button>
            </div>
          </div>
        ) : null}
      </RightDrawer>

      <RightDrawer
        open={editEoi != null}
        title="Edit Product Form"
        desktopWidthPx={560}
        onClose={() => {
          if (!isSavingEdit) setEditEoi(null);
        }}
      >
        {editEoi ? (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className={labelClass}>PRODUCT NAME:</label>
              <input
                type="text"
                value={editProductName}
                onChange={(e) => setEditProductName(e.target.value)}
                disabled
                readOnly
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm text-gray-700 outline-none disabled:cursor-not-allowed"
                placeholder="Product Name"
              />
            </div>
            <div className="space-y-1">
              <label className={labelClass}>PRODUCT DESCRIPTION:</label>
              <textarea
                value={editProductDescription}
                onChange={(e) => setEditProductDescription(e.target.value)}
                disabled={isSavingEdit || editDescriptionLoading}
                rows={5}
                className="min-h-[100px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] disabled:cursor-not-allowed disabled:bg-gray-100"
                placeholder={editDescriptionLoading ? 'Loading description...' : 'Product Description'}
              />
            </div>
            <div className="space-y-2">
              <label className={labelClass}>
                Image ({CERTIFIED_PRODUCT_IMAGE_DIMENSION_LABEL}){requiredMark}
              </label>
              <div className="space-y-2">
                {(() => {
                  const existingImageUrl = resolveCertifiedProductImageUrl(editEoi.raw as EOIProduct);
                  const previewSrc = editProductImageObjectUrl ?? existingImageUrl;
                  const handleImageAreaClick = () => {
                    if (isSavingEdit) return;
                    if (previewSrc) {
                      const newTab = window.open(previewSrc, '_blank', 'noopener,noreferrer');
                      if (newTab) newTab.opener = null;
                      return;
                    }
                    editImageInputRef.current?.click();
                  };

                  return previewSrc ? (
                    <div
                      className={`relative h-[120px] w-full overflow-hidden rounded-lg border-2 border-dashed border-primary/30 bg-surface-muted/40 transition-colors ${
                        isSavingEdit ? 'pointer-events-none opacity-70' : ''
                      }`}
                      onClick={handleImageAreaClick}
                      role="button"
                      tabIndex={isSavingEdit ? -1 : 0}
                      onKeyDown={(e) => {
                        if (isSavingEdit) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleImageAreaClick();
                        }
                      }}
                      aria-label="Open product image preview in new tab"
                    >
                      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          key={previewSrc}
                          src={previewSrc}
                          alt="Uploaded product preview"
                          className="max-h-[84px] max-w-[170px] object-contain"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (target.src.includes(GREENPRO_FALLBACK_IMAGE)) return;
                            target.src = GREENPRO_FALLBACK_IMAGE;
                            target.className = 'max-h-[84px] max-w-[170px] object-contain opacity-90';
                          }}
                        />
                      </div>
                      <div className="absolute inset-x-0 top-1 z-20 flex justify-end gap-3 pr-3">
                        {editProductImage ? (
                          <button
                            type="button"
                            disabled={isSavingEdit}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditProductImage(null);
                              setEditImageError('');
                              if (editImageInputRef.current) editImageInputRef.current.value = '';
                            }}
                            className="text-xs font-medium text-destructive underline underline-offset-2"
                          >
                            Remove
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isSavingEdit}
                          onClick={(e) => {
                            e.stopPropagation();
                            editImageInputRef.current?.click();
                          }}
                          className="text-xs font-medium text-primary underline underline-offset-2"
                        >
                          Replace
                        </button>
                      </div>
                    </div>
                  ) : (
                    <UploadZoneShell
                      disabled={isSavingEdit}
                      hint={`Image (${CERTIFIED_PRODUCT_IMAGE_DIMENSION_LABEL})`}
                      error={editImageError}
                      onActivate={() => editImageInputRef.current?.click()}
                      onBrowse={() => editImageInputRef.current?.click()}
                    />
                  );
                })()}
                {editImageError &&
                (editProductImageObjectUrl ||
                  resolveCertifiedProductImageUrl(editEoi.raw as EOIProduct)) ? (
                  <p className={fieldErrorClass}>{editImageError}</p>
                ) : null}
                <input
                  ref={editImageInputRef}
                  type="file"
                  accept={CERTIFIED_PRODUCT_IMAGE_ACCEPT}
                  className="sr-only"
                  disabled={isSavingEdit}
                  onChange={(e) => void handleEditImageChange(e)}
                />
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditEoi(null)}
                disabled={isSavingEdit}
                className={motion.btnOutline}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveEdit()}
                disabled={isSavingEdit}
                className={motion.btnPrimary}
              >
                {isSavingEdit ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ) : null}
      </RightDrawer>

      <RightDrawer
        open={nameChangeRequestEoi != null}
        title="Product Name Change Request"
        desktopWidthPx={560}
        onClose={() => {
          if (!isSubmittingNameChange) setNameChangeRequestEoi(null);
        }}
        footer={
          <div className="flex flex-wrap justify-end gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setNameChangeRequestEoi(null)}
              disabled={isSubmittingNameChange}
              className={motion.btnOutline}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleSubmitNameChangeRequest()}
              disabled={isSubmittingNameChange}
              className={motion.btnPrimary}
            >
              {isSubmittingNameChange ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        }
      >
        {nameChangeRequestEoi ? (
          <form
            className="mx-auto w-full max-w-none space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmitNameChangeRequest();
            }}
          >
            <div className="space-y-1.5">
              <label className={labelClass} htmlFor="name-change-current">
                Current name
              </label>
              <div
                id="name-change-current"
                className={`${valueMultilineClass} bg-gray-100 text-gray-700`}
              >
                <ProductNameDisplay
                  name={String(nameChangeRequestEoi.productName || '')}
                  as="div"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={labelClass} htmlFor="name-change-new">
                New product name
                {requiredMark}
              </label>
              <input
                id="name-change-new"
                type="text"
                value={requestedProductName}
                onChange={(e) => {
                  const { value, error } = applyProductNameLiveInput(e.target.value);
                  setRequestedProductName(value);
                  setNameChangeFieldErrors((prev) => ({
                    ...prev,
                    newName: error,
                  }));
                }}
                disabled={isSubmittingNameChange}
                autoComplete="off"
                className={inputClass(Boolean(nameChangeFieldErrors.newName))}
                placeholder="Enter new product name"
                aria-invalid={Boolean(nameChangeFieldErrors.newName)}
                aria-describedby={
                  nameChangeFieldErrors.newName ? 'name-change-new-error' : undefined
                }
              />
              {nameChangeFieldErrors.newName ? (
                <p id="name-change-new-error" className={fieldErrorClass} role="alert">
                  {nameChangeFieldErrors.newName}
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label className={labelClass} htmlFor="name-change-reason">
                Reason
                {requiredMark}
              </label>
              <textarea
                id="name-change-reason"
                value={nameChangeReason}
                onChange={(e) => {
                  setNameChangeReason(e.target.value);
                  if (nameChangeFieldErrors.reason) {
                    setNameChangeFieldErrors((prev) => ({ ...prev, reason: undefined }));
                  }
                }}
                disabled={isSubmittingNameChange}
                rows={4}
                className={`min-h-[100px] w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 outline-none transition-colors focus:ring-1 disabled:cursor-not-allowed disabled:bg-gray-100 ${
                  nameChangeFieldErrors.reason
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                    : 'border-gray-200 focus:border-[#15803D] focus:ring-[#15803D]/30'
                }`}
                placeholder="Enter reason for product name change"
                aria-invalid={Boolean(nameChangeFieldErrors.reason)}
                aria-describedby={
                  nameChangeFieldErrors.reason ? 'name-change-reason-error' : undefined
                }
              />
              {nameChangeFieldErrors.reason ? (
                <p id="name-change-reason-error" className={fieldErrorClass} role="alert">
                  {nameChangeFieldErrors.reason}
                </p>
              ) : null}
            </div>
          </form>
        ) : null}
      </RightDrawer>

      <CertificatePlantDownloadModal
        open={certificateDownloadTarget != null}
        eoiNumber={certificateDownloadTarget?.eoiNumber ?? ''}
        productName={certificateDownloadTarget?.productName ?? ''}
        plants={certificateDownloadPlants}
        loading={certificateDownloadPlantsLoading}
        loadError={certificateDownloadPlantsError}
        downloadingPlantKey={downloadingCertificatePlantKey}
        downloadingAll={downloadingAllCertificates}
        onClose={closeCertificateDownloadModal}
        onDownloadPlant={(plant) => void handleDownloadPlantCertificate(plant)}
        onDownloadAll={() => void handleDownloadAllPlantCertificates()}
      />
    </MainLayout>
  );
}
