"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Download } from "lucide-react";
import Link from "next/link";
import { FiHome } from "react-icons/fi";
import axios from "axios";
import { toast } from "@/lib/toast";
import AdminProductsHierarchy from "@/components/products/uncertified/UnCertifiedProductsHierarchy";
import AdminProductsEoiViewModal from "@/components/products/AdminProductsEoiViewModal";
import { PortalPagination } from "@/components/portal/portal-pagination";
import { RejectedRestoreModal } from "@/components/products/RejectedRestoreModal";
import {
  EmbeddedFilterPanel,
  FilterField,
  FilterGrid,
  FilterToggleButton,
} from "@/components/ds/filter-panel";
import { ConfirmActionModal } from "@/components/ui/ConfirmActionModal";
import { cn } from "@/lib/cn";
import { motion } from "@/lib/motion";
import {
  EMPTY_CERTIFIED_LIST_FILTERS,
  type CertifiedListFilters,
} from "@/lib/certifiedProductsListFilters";
import { useModuleActions } from "@/hooks/useModuleActions";
import { api } from "@/lib/api";
import { formatApiError, sanitizeApiUserMessage } from "@/lib/formatApiError";
import { ensureAdminExportHasData } from "@/lib/adminExportToast";
import {
  downloadAdminProductsExport,
  formatAdminProductsExportError,
} from "@/lib/adminProductsExportDownload";
import { CertifiedProductsFiltersPanel } from "@/components/products/certified/CertifiedProductsFiltersPanel";
import {
  CertifiedProductEditDrawer,
  type CertifiedProductForEdit,
  type CertifiedProductEditFormValues,
} from "@/components/products/CertifiedProductEditDrawer";
import {
  CertifiedPassportUploadDrawer,
  type CertifiedPassportUploadProduct,
  type CertifiedPassportUploadValues,
} from "@/components/products/CertifiedPassportUploadDrawer";
import {
  ADMIN_PRODUCTS_EXPORT_LIMIT_CAP,
  ITEMS_PER_PAGE,
  useAdminProductsListState,
  type AdminProductsTabSegment,
} from "@/lib/useAdminProductsListState";
import { fetchActiveProductCategoryOptions } from "@/lib/activeProductCategoryOptions";
import {
  buildAdminCertifiedProductFormData,
  patchAdminCertifiedProductPath,
  readCertifiedProductImageFromPatchResponse,
} from "@/lib/certifiedProductWorkflow";
import { isApiMutationSuccess } from "@/lib/uncertifiedProductWorkflow";
import type { RejectedRestoreTarget, UncertifiedEoi, UncertifiedUrn } from "@/lib/adminProductsList";
import { isValidMongoObjectId } from "@/lib/productMongoId";
import {
  getProductNameValidationError,
  normalizeProductNameForSubmit,
} from "@/lib/productNameValidation";
import {
  getProductDescriptionValidationError,
  normalizeProductDescriptionForSubmit,
} from "@/lib/productDescriptionValidation";
import {
  fetchPublicCertifiedProductPassport,
  updateCertifiedProductPassport,
} from "@/lib/certifiedProductPassportApi";
import {
  isExpiredReactivateConflictError,
  readExpiredReactivateProductId,
  reactivateExpiredProduct,
  reactivateExpiredUrn,
} from "@/lib/products/expiredReactivate.service";
import type { ExpiredReactivateRemovalScope } from "@/lib/expiredReactivateList";
import {
  certifiedRejectProductSuccessMessage,
  certifiedRejectUrnSuccessMessage,
  isCertifiedRejectConflictError,
  rejectCertifiedProduct,
  rejectCertifiedUrn,
  resolveCertifiedRejectErrorMessage,
} from "@/lib/products/certifiedReject.service";
import {
  allowedTargetsFromUrnRow,
  getRejectedRestoreOptions,
  isRejectedRestoreConflictError,
  restoreRejectedProduct,
  restoreRejectedUrn,
  rejectedRestoreProductSuccessMessage,
  rejectedRestoreUrnSuccessMessage,
  targetStatusForRestore,
} from "@/lib/products/rejectedRestore.service";

function findUrnRowInManufacturers(
  manufacturers: { urns: UncertifiedUrn[] }[],
  urnNo: string
): UncertifiedUrn | undefined {
  return manufacturers.flatMap((m) => m.urns).find((u) => u.urn === urnNo);
}

export type AdminStatusProductsListPageConfig = {
  title: string;
  breadcrumbLabel: string;
  apiStatus: number[];
  urnDetailsSegment: AdminProductsTabSegment;
  loadErrorMessage: string;
  emptyMessage?: string;
  searchPlaceholder?: string;
};

export default function AdminStatusProductsListPage({
  title,
  breadcrumbLabel,
  apiStatus,
  urnDetailsSegment,
  loadErrorMessage,
  emptyMessage = "No manufacturers found matching your criteria.",
  searchPlaceholder = "Search manufacturer, URN, or EOI",
}: AdminStatusProductsListPageConfig) {
  const [exporting, setExporting] = useState(false);
  const [urnFiltersOpen, setUrnFiltersOpen] = useState(false);
  const [certifiedFiltersDraft, setCertifiedFiltersDraft] = useState<CertifiedListFilters>(
    EMPTY_CERTIFIED_LIST_FILTERS
  );
  const [editCertifiedEoi, setEditCertifiedEoi] = useState<(UncertifiedEoi & { urn: string }) | null>(
    null
  );
  const [certifiedCategoryOptions, setCertifiedCategoryOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [savingCertifiedEdit, setSavingCertifiedEdit] = useState(false);
  const [passportUploadEoi, setPassportUploadEoi] = useState<(UncertifiedEoi & { urn: string }) | null>(
    null
  );
  const [passportUploadInitialValue, setPassportUploadInitialValue] = useState("");
  const [loadingPassportUploadInitial, setLoadingPassportUploadInitial] = useState(false);
  const [savingPassportUpload, setSavingPassportUpload] = useState(false);
  const [expiredReactivateBusyKey, setExpiredReactivateBusyKey] = useState<string | null>(null);
  const [expiredReactivateConfirm, setExpiredReactivateConfirm] = useState<
    | { scope: "urn"; urnNo: string; eoiCount: number }
    | { scope: "product"; urnNo: string; eoi: UncertifiedEoi }
    | null
  >(null);
  const [rejectedRestoreBusyKey, setRejectedRestoreBusyKey] = useState<string | null>(null);
  const [rejectedRestoreConfirm, setRejectedRestoreConfirm] = useState<
    | {
        scope: "urn";
        urnNo: string;
        eoiCount: number;
        allowedTargets: RejectedRestoreTarget[];
        hasCertifiedProducts: boolean;
      }
    | {
        scope: "product";
        urnNo: string;
        eoi: UncertifiedEoi;
        allowedTargets: RejectedRestoreTarget[];
        hasCertifiedProducts: boolean;
      }
    | null
  >(null);
  const [rejectedRestoreTarget, setRejectedRestoreTarget] = useState<RejectedRestoreTarget | null>(
    null
  );
  const [certifiedRejectBusyKey, setCertifiedRejectBusyKey] = useState<string | null>(null);
  const [certifiedRejectConfirm, setCertifiedRejectConfirm] = useState<
    | { scope: "urn"; urnNo: string; eoiCount: number }
    | { scope: "product"; urnNo: string; eoi: UncertifiedEoi }
    | null
  >(null);

  const isCertifiedTab = urnDetailsSegment === "certified";
  const isExpiredTab = urnDetailsSegment === "expired";
  const isRejectedTab = urnDetailsSegment === "rejected";
  const { can: canProductsAction } = useModuleActions("products");

  useEffect(() => {
    if (!isCertifiedTab) return;
    let cancelled = false;
    void fetchActiveProductCategoryOptions()
      .then((options) => {
        if (!cancelled) setCertifiedCategoryOptions(options);
      })
      .catch(() => {
        if (!cancelled) setCertifiedCategoryOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isCertifiedTab]);

  const list = useAdminProductsListState({
    apiStatus,
    loadErrorMessage,
    urnDetailsSegment,
    enableCertifiedFilters: isCertifiedTab,
  });

  const activeFilterCount = useMemo(() => {
    if (isCertifiedTab) {
      const filters = list.certifiedFilters;
      let count = 0;
      if (filters.categoryIds.length > 0) count += 1;
      if (filters.countryId) count += 1;
      if (filters.state.trim()) count += 1;
      if (filters.city.trim()) count += 1;
      if (filters.manufacturerIds.length > 0) count += 1;
      if (filters.validTillDate.trim()) count += 1;
      return count;
    }
    return (list.fromDate ? 1 : 0) + (list.toDate ? 1 : 0);
  }, [isCertifiedTab, list.certifiedFilters, list.fromDate, list.toDate]);

  const filtersHighlighted =
    urnFiltersOpen || activeFilterCount > 0 || (isCertifiedTab && list.hasActiveCertifiedFilters);

  const toggleFiltersPanel = useCallback(() => {
    setUrnFiltersOpen((prev) => {
      const next = !prev;
      if (isCertifiedTab) {
        if (next) {
          setCertifiedFiltersDraft(list.certifiedFilters);
          list.previewCertifiedFilterCountry(list.certifiedFilters.countryId);
        } else {
          setCertifiedFiltersDraft(list.certifiedFilters);
          list.previewCertifiedFilterCountry(list.certifiedFilters.countryId);
        }
      }
      return next;
    });
  }, [isCertifiedTab, list]);

  const certifiedRejectControls = useMemo(
    () =>
      isCertifiedTab
        ? {
            enabled: true,
            canToggle: canProductsAction("update"),
            busyKey: certifiedRejectBusyKey,
            onToggleUrn: (urnNo: string) => {
              const urnRow = list.manufacturers
                .flatMap((m) => m.urns)
                .find((u) => u.urn === urnNo);
              const eoiCount = urnRow?.eois.length ?? urnRow?.totalEoi ?? 0;
              setCertifiedRejectConfirm({ scope: "urn", urnNo, eoiCount });
            },
            onToggleProduct: (urnNo: string, eoi: UncertifiedEoi) => {
              const productId = (eoi.productApiId || eoi.productMongoId).trim();
              if (!productId) {
                toast.error("Product id missing — cannot reject this EOI.");
                return;
              }
              setCertifiedRejectConfirm({ scope: "product", urnNo, eoi });
            },
          }
        : undefined,
    [isCertifiedTab, canProductsAction, certifiedRejectBusyKey, list.manufacturers]
  );

  const confirmCertifiedReject = useCallback(async () => {
    if (!certifiedRejectConfirm) return;
    const busyKey =
      certifiedRejectConfirm.scope === "urn"
        ? `urn:${certifiedRejectConfirm.urnNo}`
        : `eoi:${certifiedRejectConfirm.eoi.productApiId || certifiedRejectConfirm.eoi.productMongoId || certifiedRejectConfirm.eoi.id}`;
    setCertifiedRejectBusyKey(busyKey);
    try {
      if (certifiedRejectConfirm.scope === "urn") {
        const result = await rejectCertifiedUrn(certifiedRejectConfirm.urnNo);
        toast.success(certifiedRejectUrnSuccessMessage(result.updatedCount));
      } else {
        const { urnNo, eoi } = certifiedRejectConfirm;
        await rejectCertifiedProduct({
          urnNo,
          productId: (eoi.productApiId || eoi.productMongoId).trim(),
          eoiNo: eoi.eoiNumber !== "-" ? eoi.eoiNumber : undefined,
        });
        toast.success(
          certifiedRejectProductSuccessMessage(
            eoi.eoiNumber !== "-" ? eoi.eoiNumber : undefined
          )
        );
      }
      setCertifiedRejectConfirm(null);
      await list.loadManufacturers();
    } catch (e) {
      if (isCertifiedRejectConflictError(e)) {
        toast.error("Product status was updated elsewhere. Refreshing list.");
        setCertifiedRejectConfirm(null);
        await list.loadManufacturers();
        return;
      }
      const msg = resolveCertifiedRejectErrorMessage(e);
      toast.error(msg);
    } finally {
      setCertifiedRejectBusyKey(null);
    }
  }, [certifiedRejectConfirm, list]);

  const expiredReactivateControls = useMemo(
    () =>
      isExpiredTab
        ? {
            enabled: true,
            canToggle: canProductsAction("update"),
            busyKey: expiredReactivateBusyKey,
            onToggleUrn: (urnNo: string) => {
              const urnRow = list.manufacturers
                .flatMap((m) => m.urns)
                .find((u) => u.urn === urnNo);
              const eoiCount = urnRow?.eois.length ?? urnRow?.totalEoi ?? 0;
              setExpiredReactivateConfirm({ scope: "urn", urnNo, eoiCount });
            },
            onToggleProduct: (urnNo: string, eoi: UncertifiedEoi) => {
              if (!readExpiredReactivateProductId(eoi)) {
                toast.error("Product id missing — cannot reactivate this EOI.");
                return;
              }
              setExpiredReactivateConfirm({ scope: "product", urnNo, eoi });
            },
          }
        : undefined,
    [
      isExpiredTab,
      canProductsAction,
      expiredReactivateBusyKey,
      list.manufacturers,
    ]
  );

  const confirmExpiredReactivate = useCallback(async () => {
    if (!expiredReactivateConfirm) return;
    const removalScope: ExpiredReactivateRemovalScope =
      expiredReactivateConfirm.scope === "urn"
        ? { type: "urn", urnNo: expiredReactivateConfirm.urnNo }
        : {
            type: "product",
            urnNo: expiredReactivateConfirm.urnNo,
            productId: readExpiredReactivateProductId(expiredReactivateConfirm.eoi),
          };
    const busyKey =
      expiredReactivateConfirm.scope === "urn"
        ? `urn:${expiredReactivateConfirm.urnNo}`
        : `eoi:${readExpiredReactivateProductId(expiredReactivateConfirm.eoi) || expiredReactivateConfirm.eoi.id}`;
    setExpiredReactivateBusyKey(busyKey);
    const syncExpiredListAfterReactivate = (successMessage: string) => {
      list.applyExpiredReactivateRemoval(removalScope);
      setExpiredReactivateConfirm(null);
      toast.success(successMessage);
      void list.loadManufacturers();
    };
    try {
      if (expiredReactivateConfirm.scope === "urn") {
        const result = await reactivateExpiredUrn(expiredReactivateConfirm.urnNo);
        syncExpiredListAfterReactivate(
          result.updatedCount === 1
            ? "1 product moved to Certified Products."
            : `${result.updatedCount} products moved to Certified Products.`
        );
      } else {
        const { eoi } = expiredReactivateConfirm;
        if (removalScope.type !== "product" || !removalScope.productId) {
          toast.error("Product id missing — cannot reactivate this EOI.");
          return;
        }
        await reactivateExpiredProduct({
          urnNo: removalScope.urnNo,
          productId: removalScope.productId,
          eoiNo: eoi.eoiNumber,
        });
        syncExpiredListAfterReactivate(`${eoi.eoiNumber} moved to Certified Products.`);
      }
    } catch (e) {
      if (isExpiredReactivateConflictError(e)) {
        const successMessage =
          expiredReactivateConfirm.scope === "urn"
            ? "Products moved to Certified Products."
            : `${expiredReactivateConfirm.eoi.eoiNumber} moved to Certified Products.`;
        syncExpiredListAfterReactivate(successMessage);
        return;
      }
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to move product to Certified";
      toast.error(msg);
    } finally {
      setExpiredReactivateBusyKey(null);
    }
  }, [expiredReactivateConfirm, list]);

  const resolveRejectedRestoreTargets = useCallback(
    async (urnNo: string, urnRow: UncertifiedUrn | undefined) => {
      const fromList = urnRow ? allowedTargetsFromUrnRow(urnRow) : null;
      if (fromList) {
        return {
          allowedTargets: fromList,
          hasCertifiedProducts:
            urnRow?.hasCertifiedProducts ??
            (fromList.length === 1 && fromList[0] === "certified"),
        };
      }
      const opts = await getRejectedRestoreOptions(urnNo);
      return {
        allowedTargets: opts.allowedTargets,
        hasCertifiedProducts: opts.hasCertifiedProducts,
      };
    },
    []
  );

  const rejectedRestoreControls = useMemo(
    () =>
      isRejectedTab
        ? {
            enabled: true,
            canToggle: canProductsAction("update"),
            busyKey: rejectedRestoreBusyKey,
            onToggleUrn: (urnNo: string) => {
              void (async () => {
                const urnRow = findUrnRowInManufacturers(list.manufacturers, urnNo);
                const busyKey = `urn:${urnNo}`;
                setRejectedRestoreBusyKey(busyKey);
                try {
                  const { allowedTargets, hasCertifiedProducts } =
                    await resolveRejectedRestoreTargets(urnNo, urnRow);
                  const eoiCount =
                    urnRow?.rejectedProductCount ?? urnRow?.eois.length ?? urnRow?.totalEoi ?? 0;
                  setRejectedRestoreTarget(
                    allowedTargets.length === 1 ? allowedTargets[0] : null
                  );
                  setRejectedRestoreConfirm({
                    scope: "urn",
                    urnNo,
                    eoiCount,
                    allowedTargets,
                    hasCertifiedProducts,
                  });
                } catch (e) {
                  const msg = axios.isAxiosError(e)
                    ? formatApiError(e)
                    : e instanceof Error
                      ? e.message
                      : "Failed to load restore options";
                  toast.error(msg);
                } finally {
                  setRejectedRestoreBusyKey(null);
                }
              })();
            },
            onToggleProduct: (urnNo: string, eoi: UncertifiedEoi) => {
              const productId = (eoi.productApiId || eoi.productMongoId).trim();
              if (!productId) {
                toast.error("Product id missing — cannot restore this EOI.");
                return;
              }
              void (async () => {
                const urnRow = findUrnRowInManufacturers(list.manufacturers, urnNo);
                const busyKey = `eoi:${productId}`;
                setRejectedRestoreBusyKey(busyKey);
                try {
                  const { allowedTargets, hasCertifiedProducts } =
                    await resolveRejectedRestoreTargets(urnNo, urnRow);
                  setRejectedRestoreTarget(
                    allowedTargets.length === 1 ? allowedTargets[0] : null
                  );
                  setRejectedRestoreConfirm({
                    scope: "product",
                    urnNo,
                    eoi,
                    allowedTargets,
                    hasCertifiedProducts,
                  });
                } catch (e) {
                  const msg = axios.isAxiosError(e)
                    ? formatApiError(e)
                    : e instanceof Error
                      ? e.message
                      : "Failed to load restore options";
                  toast.error(msg);
                } finally {
                  setRejectedRestoreBusyKey(null);
                }
              })();
            },
          }
        : undefined,
    [
      isRejectedTab,
      canProductsAction,
      rejectedRestoreBusyKey,
      list.manufacturers,
      resolveRejectedRestoreTargets,
    ]
  );

  const confirmRejectedRestore = useCallback(async () => {
    if (!rejectedRestoreConfirm || !rejectedRestoreTarget) return;
    const busyKey =
      rejectedRestoreConfirm.scope === "urn"
        ? `urn:${rejectedRestoreConfirm.urnNo}`
        : `eoi:${rejectedRestoreConfirm.eoi.productApiId || rejectedRestoreConfirm.eoi.productMongoId || rejectedRestoreConfirm.eoi.id}`;
    setRejectedRestoreBusyKey(busyKey);
    const targetStatus = targetStatusForRestore(rejectedRestoreTarget);
    try {
      if (rejectedRestoreConfirm.scope === "urn") {
        const result = await restoreRejectedUrn({
          urnNo: rejectedRestoreConfirm.urnNo,
          targetStatus,
        });
        toast.success(rejectedRestoreUrnSuccessMessage(result.updatedCount));
      } else {
        const { urnNo, eoi } = rejectedRestoreConfirm;
        const productId = (eoi.productApiId || eoi.productMongoId).trim();
        await restoreRejectedProduct({
          urnNo,
          productId,
          eoiNo: eoi.eoiNumber !== "-" ? eoi.eoiNumber : undefined,
          targetStatus,
        });
        toast.success(rejectedRestoreProductSuccessMessage(eoi.eoiNumber));
      }
      setRejectedRestoreConfirm(null);
      setRejectedRestoreTarget(null);
      await list.loadManufacturers();
    } catch (e) {
      if (isRejectedRestoreConflictError(e)) {
        toast.error("Product status was updated elsewhere. Refreshing list.");
        setRejectedRestoreConfirm(null);
        setRejectedRestoreTarget(null);
        await list.loadManufacturers();
        return;
      }
      const msg = axios.isAxiosError(e)
        ? formatApiError(e)
        : e instanceof Error
          ? e.message
          : "Failed to restore product";
      toast.error(msg);
    } finally {
      setRejectedRestoreBusyKey(null);
    }
  }, [rejectedRestoreConfirm, rejectedRestoreTarget, list]);

  const handleExport = useCallback(async () => {
    if (exporting) return;
    if (!ensureAdminExportHasData(list.total)) return;

    setExporting(true);
    try {
      const exportLimit = Math.min(Math.max(list.total, ITEMS_PER_PAGE), ADMIN_PRODUCTS_EXPORT_LIMIT_CAP);
      await downloadAdminProductsExport(list.buildRequestPayload(1, exportLimit));
      toast.success("Export downloaded");
    } catch (e) {
      toast.error(formatAdminProductsExportError(e));
    } finally {
      setExporting(false);
    }
  }, [exporting, list.buildRequestPayload, list.total]);

  const certifiedEditProduct: CertifiedProductForEdit | null = editCertifiedEoi
    ? {
        id: editCertifiedEoi.productMongoId,
        urn: editCertifiedEoi.urn,
        eoiNumber: editCertifiedEoi.eoiNumber,
        name: editCertifiedEoi.productName === "-" ? "" : editCertifiedEoi.productName,
        categoryId:
          editCertifiedEoi.categoryMongoId ||
          certifiedCategoryOptions.find((o) => o.label === editCertifiedEoi.category)?.value ||
          "",
        categoryLabel: editCertifiedEoi.category,
        productDetails: editCertifiedEoi.productDetails,
        validTillDate: editCertifiedEoi.validTill,
        productImage: editCertifiedEoi.productImage,
      }
    : null;

  const handleSaveCertifiedEdit = useCallback(
    async (values: CertifiedProductEditFormValues) => {
      if (!editCertifiedEoi) return;
      const productId = editCertifiedEoi.productMongoId.trim();
      const urnNo = editCertifiedEoi.urn.trim();
      const eoiNo = editCertifiedEoi.eoiNumber.trim();

      if (!productId || !isValidMongoObjectId(productId)) {
        toast.error("Missing valid product id from list API. Refresh and try again.");
        return;
      }
      if (!urnNo || urnNo === "-") {
        toast.error("Missing URN for this product.");
        return;
      }
      if (!eoiNo || eoiNo === "-") {
        toast.error("Missing EOI number for this product.");
        return;
      }

      const productName = normalizeProductNameForSubmit(values.productName);
      const productDetails = normalizeProductDescriptionForSubmit(values.productDescription);
      const nameError = getProductNameValidationError(productName);
      const detailsError = getProductDescriptionValidationError(productDetails);
      if (nameError) {
        toast.error(nameError);
        return;
      }
      if (detailsError) {
        toast.error(detailsError);
        return;
      }
      const categoryId =
        editCertifiedEoi.categoryMongoId.trim() ||
        certifiedCategoryOptions.find((o) => o.label === editCertifiedEoi.category)?.value?.trim() ||
        "";
      if (!categoryId || !isValidMongoObjectId(categoryId)) {
        toast.error("Product category cannot be changed for certified products.");
        return;
      }
      if (!values.validTillDate.trim()) {
        toast.error("Valid till date is required.");
        return;
      }

      setSavingCertifiedEdit(true);
      try {
        const formData = buildAdminCertifiedProductFormData({
          productName,
          productDetails,
          urnNo,
          eoiNo,
          categoryId,
          validTillDate: values.validTillDate.trim(),
          image: values.image,
          removeExistingImage: values.removeExistingImage,
        });
        const { data } = await api.patch<{ success?: boolean; message?: string }>(
          patchAdminCertifiedProductPath(productId),
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
        if (!isApiMutationSuccess(data)) {
          throw new Error(data?.message || "Failed to update certified product");
        }
        const updatedImage = readCertifiedProductImageFromPatchResponse(data);
        list.applyCertifiedProductEdit({
          productMongoId: productId,
          urnNo,
          productName,
          productDetails,
          validTill: values.validTillDate.trim(),
          clearProductImage: values.removeExistingImage && !values.image,
          productImage: updatedImage,
        });
        setEditCertifiedEoi(null);
        toast.success(sanitizeApiUserMessage(data?.message, "Certified product updated successfully"));
        void list.loadManufacturers();
      } catch (e) {
        const msg = axios.isAxiosError(e)
          ? formatApiError(e)
          : e instanceof Error
            ? e.message
            : "Failed to update certified product";
        toast.error(msg);
      } finally {
        setSavingCertifiedEdit(false);
      }
    },
    [editCertifiedEoi, list]
  );

  const passportUploadProduct: CertifiedPassportUploadProduct | null = passportUploadEoi
    ? {
        id: passportUploadEoi.productMongoId,
        urn: passportUploadEoi.urn,
        eoiNumber: passportUploadEoi.eoiNumber,
        name: passportUploadEoi.productName,
      }
    : null;

  const handleOpenPassportUpload = useCallback(async (eoi: UncertifiedEoi, urn: string) => {
    const next = { ...eoi, urn };
    setPassportUploadEoi(next);
    setPassportUploadInitialValue("");

    const productId = String(next.productMongoId ?? "").trim();
    if (!productId || !isValidMongoObjectId(productId)) {
      return;
    }

    setLoadingPassportUploadInitial(true);
    try {
      const existingPassport = await fetchPublicCertifiedProductPassport(productId);
      setPassportUploadInitialValue(existingPassport);
    } catch {
      setPassportUploadInitialValue("");
    } finally {
      setLoadingPassportUploadInitial(false);
    }
  }, []);

  const handleSavePassportUpload = useCallback(
    async (values: CertifiedPassportUploadValues) => {
      if (!passportUploadEoi) return;
      const productId = passportUploadEoi.productMongoId.trim();
      const urnNo = passportUploadEoi.urn.trim();
      const eoiNo = passportUploadEoi.eoiNumber.trim();
      if (!productId || !isValidMongoObjectId(productId)) {
        toast.error("Missing valid product id from list API. Refresh and try again.");
        return;
      }
      if (!urnNo || urnNo === "-" || !eoiNo || eoiNo === "-") {
        toast.error("Missing URN or EOI number for this product.");
        return;
      }
      const passport = String(values.passport ?? "");

      setSavingPassportUpload(true);
      try {
        const data = await updateCertifiedProductPassport(productId, passport);
        if (!isApiMutationSuccess(data)) {
          throw new Error(data?.message || "Failed to save passport details");
        }
        setPassportUploadEoi(null);
        setPassportUploadInitialValue("");
        toast.success(sanitizeApiUserMessage(data?.message, "Passport details saved successfully"));
        await list.resetSearchAfterListMutation();
      } catch (e) {
        const msg = axios.isAxiosError(e)
          ? formatApiError(e)
          : e instanceof Error
            ? e.message
            : "Failed to save passport details";
        toast.error(msg);
      } finally {
        setSavingPassportUpload(false);
      }
    },
    [passportUploadEoi, list]
  );

  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-semibold text-[#2d5a45] dark:text-emerald-700">{title}</h1>
        <span className="hidden h-6 w-px bg-gray-400 lg:inline" />
        <nav className="flex items-center gap-2 text-sm text-gray-500" aria-label="Breadcrumb">
          <Link href="/dashboard" className="hover:text-gray-700 dark:hover:text-gray-300">
            <FiHome size={16} />
          </Link>
          <span>&gt;</span>
          <span>Products</span>
          <span>&gt;</span>
          <span className="font-medium text-[#3d6b4f] dark:text-emerald-500">{breadcrumbLabel}</span>
        </nav>
      </div>

      <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-sm">
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
          <div className="relative min-w-[12rem] flex-1 sm:max-w-md" role="search">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              value={list.search}
              onChange={(e) => list.setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className={cn(motion.input, "pl-9")}
            />
          </div>

          <FilterToggleButton
            active={filtersHighlighted}
            count={activeFilterCount}
            onClick={toggleFiltersPanel}
          />

          <button
            type="button"
            className={cn(motion.btnOutline, "inline-flex h-9 items-center gap-2 px-3 text-sm")}
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            <Download className="h-4 w-4" aria-hidden />
            {exporting ? "Please wait..." : "Export"}
          </button>
        </div>

        <EmbeddedFilterPanel
          open={urnFiltersOpen}
          title="More filters"
          description={
            isCertifiedTab
              ? "Filter certified products by category, location, manufacturer, or validity."
              : "Filter products by date range."
          }
          applyLabel={isCertifiedTab ? "Search" : "Apply filters"}
          onClear={() => {
            if (isCertifiedTab) {
              list.resetCertifiedFilters();
              setCertifiedFiltersDraft(EMPTY_CERTIFIED_LIST_FILTERS);
            } else {
              list.setFromDate("");
              list.setToDate("");
            }
            setUrnFiltersOpen(false);
          }}
          onCancel={() => {
            if (isCertifiedTab) {
              setCertifiedFiltersDraft(list.certifiedFilters);
              list.previewCertifiedFilterCountry(list.certifiedFilters.countryId);
            }
            setUrnFiltersOpen(false);
          }}
          onApply={() => {
            if (isCertifiedTab) {
              list.applyCertifiedFilters(certifiedFiltersDraft);
            }
            setUrnFiltersOpen(false);
          }}
        >
          {isCertifiedTab ? (
            <CertifiedProductsFiltersPanel
              filters={certifiedFiltersDraft}
              onCategoryIdsChange={(values) =>
                setCertifiedFiltersDraft((prev) => ({ ...prev, categoryIds: values }))
              }
              onCountryIdChange={(countryId) => {
                setCertifiedFiltersDraft((prev) => ({ ...prev, countryId }));
                list.previewCertifiedFilterCountry(countryId);
              }}
              onStateChange={(state) =>
                setCertifiedFiltersDraft((prev) => ({ ...prev, state }))
              }
              onCityChange={(value) =>
                setCertifiedFiltersDraft((prev) => ({ ...prev, city: value }))
              }
              onManufacturerIdsChange={(values) =>
                setCertifiedFiltersDraft((prev) => ({ ...prev, manufacturerIds: values }))
              }
              onValidTillDateChange={(validTillDate) =>
                setCertifiedFiltersDraft((prev) => ({ ...prev, validTillDate }))
              }
              categoryOptions={list.certifiedFilterOptions.categoryOptions}
              manufacturerOptions={list.certifiedFilterOptions.manufacturerOptions}
              countryOptions={list.countryOptions}
              filterOptionsLoading={list.certifiedFilterOptionsLoading}
            />
          ) : (
            <FilterGrid className="lg:grid-cols-2">
              <FilterField label="From date">
                <input
                  type="date"
                  value={list.fromDate}
                  onChange={(e) => list.setFromDate(e.target.value)}
                  className={motion.input}
                  aria-label="From date"
                />
              </FilterField>
              <FilterField label="To date">
                <input
                  type="date"
                  value={list.toDate}
                  onChange={(e) => list.setToDate(e.target.value)}
                  className={motion.input}
                  aria-label="To date"
                />
              </FilterField>
            </FilterGrid>
          )}
        </EmbeddedFilterPanel>

        <AdminProductsHierarchy
        manufacturers={list.manufacturers}
        listLoading={list.listLoading}
        listError={list.listError}
        expandedManufacturerId={list.expandedManufacturerId}
        expandedUrnKey={list.expandedUrnKey}
        eoiSearch={list.eoiSearch}
        eoiPages={list.eoiPages}
        eoiActions={isCertifiedTab ? "editOnly" : "viewOnly"}
        emptyMessage={emptyMessage}
        onToggleManufacturer={list.toggleManufacturer}
        onToggleUrn={list.toggleUrn}
        onEoiSearchChange={(urnKey, value) => {
          list.setEoiSearch((prev) => ({ ...prev, [urnKey]: value }));
          list.setEoiPages((prev) => ({ ...prev, [urnKey]: 1 }));
        }}
        onEoiPageChange={(urnKey, page) => {
          list.setEoiPages((prev) => ({ ...prev, [urnKey]: page }));
        }}
        onNavigateUrnDetails={list.navigateToDetails}
        onViewEoi={(eoi, urn, manufacturerName) => list.setViewEoi({ ...eoi, urn, manufacturerName })}
        onEditEoi={
          isCertifiedTab
            ? (eoi, urn) => setEditCertifiedEoi({ ...eoi, urn })
            : undefined
        }
        onPassportEoi={
          isCertifiedTab
            ? (eoi, urn) => {
                void handleOpenPassportUpload(eoi, urn);
              }
            : undefined
        }
        expiredReactivate={expiredReactivateControls}
        rejectedRestore={rejectedRestoreControls}
        certifiedReject={certifiedRejectControls}
      />

      <div className="flex flex-col gap-3 pt-1.5 sm:flex-row sm:items-center sm:justify-between text-[14px] [&_*]:!text-[14px]">
        <p className="text-gray-500 dark:text-gray-400">
          Showing {list.total === 0 ? 0 : list.startIndex + 1} to{" "}
          {Math.min(list.startIndex + list.manufacturers.length, list.total)} of {list.total} entries
        </p>
        <PortalPagination
          currentPage={list.currentPage}
          totalPages={list.totalPages}
          onPageChange={(page) => list.setCurrentPage(page)}
        />
      </div>
      </div>

      <AdminProductsEoiViewModal eoi={list.viewEoi} onClose={() => list.setViewEoi(null)} />

      <ConfirmActionModal
        open={certifiedRejectConfirm != null}
        title="Move to Rejected Products"
        description={
          certifiedRejectConfirm?.scope === "urn" ? (
            <>
              Move all {certifiedRejectConfirm.eoiCount} certified product
              {certifiedRejectConfirm.eoiCount === 1 ? "" : "s"} under{" "}
              <span className="font-semibold">{certifiedRejectConfirm.urnNo}</span> to the Rejected
              Products list?
            </>
          ) : certifiedRejectConfirm?.scope === "product" ? (
            <>
              Move <span className="font-semibold">{certifiedRejectConfirm.eoi.eoiNumber}</span>
              {certifiedRejectConfirm.eoi.productName &&
              certifiedRejectConfirm.eoi.productName !== "-" ? (
                <> ({certifiedRejectConfirm.eoi.productName})</>
              ) : null}{" "}
              under <span className="font-semibold">{certifiedRejectConfirm.urnNo}</span> to Rejected
              Products?
            </>
          ) : null
        }
        confirmLabel="Move to Rejected"
        confirmVariant="danger"
        isLoading={Boolean(certifiedRejectBusyKey)}
        onCancel={() => {
          if (!certifiedRejectBusyKey) setCertifiedRejectConfirm(null);
        }}
        onConfirm={() => void confirmCertifiedReject()}
      />

      <RejectedRestoreModal
        open={rejectedRestoreConfirm != null}
        title={
          rejectedRestoreConfirm?.scope === "urn" ? "Restore URN" : "Restore EOI"
        }
        description={
          rejectedRestoreConfirm?.scope === "urn" ? (
            <>
              Restore all {rejectedRestoreConfirm.eoiCount} rejected product
              {rejectedRestoreConfirm.eoiCount === 1 ? "" : "s"} under{" "}
              <span className="font-semibold">{rejectedRestoreConfirm.urnNo}</span> to:
            </>
          ) : rejectedRestoreConfirm?.scope === "product" ? (
            <>
              Restore <span className="font-semibold">{rejectedRestoreConfirm.eoi.eoiNumber}</span>
              {rejectedRestoreConfirm.eoi.productName &&
              rejectedRestoreConfirm.eoi.productName !== "-" ? (
                <> ({rejectedRestoreConfirm.eoi.productName})</>
              ) : null}{" "}
              under <span className="font-semibold">{rejectedRestoreConfirm.urnNo}</span> to:
            </>
          ) : (
            ""
          )
        }
        allowedTargets={rejectedRestoreConfirm?.allowedTargets ?? []}
        selectedTarget={rejectedRestoreTarget}
        onSelectTarget={setRejectedRestoreTarget}
        gateNote={
          rejectedRestoreConfirm?.hasCertifiedProducts
            ? "This URN already has certified products. Restore to Certified only."
            : "Certified Products is only available after this URN has at least one certified product."
        }
        confirmLabel="Restore"
        isLoading={Boolean(rejectedRestoreBusyKey)}
        onCancel={() => {
          if (!rejectedRestoreBusyKey) {
            setRejectedRestoreConfirm(null);
            setRejectedRestoreTarget(null);
          }
        }}
        onConfirm={() => void confirmRejectedRestore()}
      />

      <ConfirmActionModal
        open={expiredReactivateConfirm != null}
        title="Move to Certified Products"
        description={
          expiredReactivateConfirm?.scope === "urn" ? (
            <>
              Move all {expiredReactivateConfirm.eoiCount} expired product
              {expiredReactivateConfirm.eoiCount === 1 ? "" : "s"} under{" "}
              <span className="font-semibold">{expiredReactivateConfirm.urnNo}</span> back to the
              Certified Products list?
            </>
          ) : expiredReactivateConfirm?.scope === "product" ? (
            <>
              Move <span className="font-semibold">{expiredReactivateConfirm.eoi.eoiNumber}</span>
              {expiredReactivateConfirm.eoi.productName &&
              expiredReactivateConfirm.eoi.productName !== "-" ? (
                <> ({expiredReactivateConfirm.eoi.productName})</>
              ) : null}{" "}
              under <span className="font-semibold">{expiredReactivateConfirm.urnNo}</span> back to
              Certified Products?
            </>
          ) : null
        }
        confirmLabel="Move to Certified"
        confirmVariant="primary"
        isLoading={Boolean(expiredReactivateBusyKey)}
        onCancel={() => {
          if (!expiredReactivateBusyKey) setExpiredReactivateConfirm(null);
        }}
        onConfirm={() => void confirmExpiredReactivate()}
      />

      {isCertifiedTab ? (
        <>
          <CertifiedProductEditDrawer
            open={editCertifiedEoi != null}
            product={certifiedEditProduct}
            categoryOptions={certifiedCategoryOptions}
            saving={savingCertifiedEdit}
            onClose={() => {
              if (!savingCertifiedEdit) setEditCertifiedEoi(null);
            }}
            onSave={handleSaveCertifiedEdit}
          />
          <CertifiedPassportUploadDrawer
            open={passportUploadEoi != null}
            product={passportUploadProduct}
            initialPassport={passportUploadInitialValue}
            loadingInitialPassport={loadingPassportUploadInitial}
            saving={savingPassportUpload}
            onClose={() => {
              if (!savingPassportUpload) {
                setPassportUploadEoi(null);
                setPassportUploadInitialValue("");
                setLoadingPassportUploadInitial(false);
              }
            }}
            onSave={handleSavePassportUpload}
          />
        </>
      ) : null}
    </div>
  );
}
