'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Recycle } from 'lucide-react';
import toast from 'react-hot-toast';
import VendorSectionHeader from '@/components/urn-details/VendorSectionHeader';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import RenewSectionFooter from '@/components/renew-process/RenewSectionFooter';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { RenewSupportingDocumentsUpload } from '@/components/renew-process/RenewSupportingDocumentsUpload';
import { useRenewDocumentSoftDelete } from '@/hooks/useRenewDocumentSoftDelete';
import { VendorWasteManagementUnitsEditor } from '@/components/waste/VendorWasteManagementUnitsEditor';
import { useRenewalContext } from '@/context/RenewalContext';
import { useVendorWasteManagementUnits } from '@/hooks/useVendorWasteManagementUnits';
import { isMpWmSupportingDocAllowed } from '@/lib/mpWmSupportingDocumentUpload';
import { dedupeManufacturingUnits, type ManufacturingUnitLike } from '@/lib/processManufacturingAggregate';
import {
  collectRenewKeepDocumentIdsAfterDelete,
  filterRenewVisibleDocuments,
} from '@/lib/renew/renewDocumentKeepList';
import { verifyRenewSectionDocumentStillPresent } from '@/lib/renew/renewDocumentVerify';
import {
  renewTabShowsResubmitNextOnly,
  resolveRenewProcessTabReadOnly,
} from '@/lib/renew/renewTabResubmit';
import {
  getRenewDetailsPrimaryRow,
  readRenewSectionDocuments,
  type RenewDetailsShape,
} from '@/lib/renew/renewDetailsExtract';
import { toRenewDetailsShape } from '@/services/renew/renewUrnDetails.service';
import { renewWmManufacturingUnitsService } from '@/services/renew/renewWmManufacturingUnits.service';
import {
  collectExistingDocumentIds,
  getRenewWasteManagement,
  resolveRenewExistingDocumentIds,
  submitRenewWasteManagement,
} from '@/services/renew/renewProcessSections.service';
import {
  applyRenewUnitsOpenMap,
  mergeRenewUnitsHydrationWithStoredOpenState,
  wrapRenewUnitsSetter,
} from '@/lib/renew/renewAccordionSessionState';
import { mapWmApiRowsToUnitRows } from '@/lib/wasteManagementProcessUnitModel';
import { useRenewIntroAccordion } from '@/lib/renew/useRenewAccordionState';
import { FORM_AT_LEAST_ONE_FIELD_MESSAGE } from '@/lib/formAtLeastOneFieldMessage';
import { hasAnyWasteManagementFormFieldFilled } from '@/lib/wasteManagementFormFilled';

const RENEW_WM_SECTION_KEY = 'wm';

function readDocs(source: unknown): Array<Record<string, unknown>> {
  if (!source || typeof source !== 'object') return [];
  const rec = source as Record<string, unknown>;
  const docs = rec.all_renew_product_documents ?? rec.process_waste_management_documents ?? rec.documents;
  if (!Array.isArray(docs)) return [];
  return docs.filter((doc) => {
    const form = String((doc as Record<string, unknown>).documentForm ?? '').toLowerCase();
    return form.includes('process_waste');
  }) as Array<Record<string, unknown>>;
}

function readWmUnitsFromSources(
  detailsShape: RenewDetailsShape | null,
  sectionData?: Record<string, unknown>
): unknown[] {
  const row = getRenewDetailsPrimaryRow(detailsShape);
  const fromRow = row?.process_wm_manufacturing_units ?? row?.process_renew_wm_manufacturing_units;
  const fromRoot =
    detailsShape?.rawRoot?.process_wm_manufacturing_units ??
    detailsShape?.rawRoot?.process_renew_wm_manufacturing_units;
  const fromSection =
    sectionData?.process_wm_manufacturing_units ?? sectionData?.process_renew_wm_manufacturing_units;
  const candidates = [fromRow, fromRoot, fromSection].find((v) => Array.isArray(v) && v.length > 0);
  return Array.isArray(candidates) ? candidates : [];
}

export default function RenewWasteManagementTab() {
  const router = useRouter();
  const {
    urnNo,
    urnStatus,
    productRenewStatus,
    renewalCycleId,
    urnDetails,
    quickView,
    detailsLoading,
    refetchAll,
    vendorTabReviewGuidance,
  } = useRenewalContext();
  const readOnly = resolveRenewProcessTabReadOnly(urnStatus, vendorTabReviewGuidance, 'waste-management');
  const showResubmitNextOnly = renewTabShowsResubmitNextOnly(
    urnStatus,
    vendorTabReviewGuidance,
    'waste-management'
  );
  const manufacturingTabHref = `/renew-process/${encodeURIComponent(urnNo)}/manufacturing`;
  const innovationTabHref = `/renew-process/${encodeURIComponent(urnNo)}/innovation`;
  const detailsShape = useMemo(() => toRenewDetailsShape(urnDetails), [urnDetails]);

  const {
    wasteManagementUnits,
    setWasteManagementUnits,
    patchWasteManagementUnit,
    handleHazardousWasteYear1Change,
    handleHazardousWasteYear2Change,
    handleHazardousWasteYear3Change,
    handleWasteManagementUnitNameChange,
    addWasteManagementUnit,
    removeWasteManagementUnit,
    buildSubmitPayloads,
    setRawServerWmRows,
  } = useVendorWasteManagementUnits();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const skipUnitsPersistRef = useRef(false);
  const accordionScope = useMemo(
    () => ({ sectionKey: RENEW_WM_SECTION_KEY, urnNo, renewalCycleId }),
    [urnNo, renewalCycleId]
  );
  const { isOpen: isIntroOpen, toggleIntro: toggleIntroOpen, restoreIntro } = useRenewIntroAccordion(
    accordionScope
  );
  const setWasteManagementUnitsWithPersist = useMemo(
    () => wrapRenewUnitsSetter(setWasteManagementUnits, accordionScope, skipUnitsPersistRef),
    [setWasteManagementUnits, accordionScope]
  );
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [keepDocumentIds, setKeepDocumentIds] = useState<number[] | null>(null);
  const [supportingDocsError, setSupportingDocsError] = useState<string | null>(null);
  const [deleteUnitConfirm, setDeleteUnitConfirm] = useState<{ unitId: string; label: string } | null>(null);
  const lastHydratedKeyRef = useRef('');
  const skipHydrateOnceRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);

  const hydrateWmRowsFromApi = useCallback(
    (rawRows: unknown[]) => {
      setRawServerWmRows(rawRows);
      const mapped = mapWmApiRowsToUnitRows(
        dedupeManufacturingUnits(rawRows as ManufacturingUnitLike[])
      );
      skipUnitsPersistRef.current = true;
      setWasteManagementUnits(
        mergeRenewUnitsHydrationWithStoredOpenState(
          urnNo,
          RENEW_WM_SECTION_KEY,
          mapped,
          renewalCycleId
        )
      );
      skipUnitsPersistRef.current = false;
    },
    [urnNo, renewalCycleId, setRawServerWmRows, setWasteManagementUnits]
  );

  const restoreWasteAccordionState = useCallback(() => {
    skipUnitsPersistRef.current = true;
    setWasteManagementUnits((prev) =>
      applyRenewUnitsOpenMap(urnNo, RENEW_WM_SECTION_KEY, prev, renewalCycleId)
    );
    restoreIntro();
    skipUnitsPersistRef.current = false;
  }, [urnNo, renewalCycleId, setWasteManagementUnits, restoreIntro]);

  const hydrate = useCallback(async () => {
    if (skipHydrateOnceRef.current) {
      skipHydrateOnceRef.current = false;
      restoreWasteAccordionState();
      return;
    }

    const initialRows = readWmUnitsFromSources(detailsShape);
    const hydrationKey = `${urnNo}|${initialRows.length}`;
    if (lastHydratedKeyRef.current === hydrationKey && initialRows.length > 0) {
      restoreWasteAccordionState();
      setLoading(false);
      hasLoadedOnceRef.current = true;
      return;
    }
    lastHydratedKeyRef.current = hydrationKey;

    const showPageLoader = !hasLoadedOnceRef.current;
    if (showPageLoader) setLoading(true);
    try {
      let sectionData: Record<string, unknown> | undefined;

      if (initialRows.length > 0) {
        hydrateWmRowsFromApi(initialRows);
      } else {
        try {
          sectionData = await getRenewWasteManagement(urnNo, renewalCycleId);
        } catch {
          sectionData = undefined;
        }

        const sectionRows = readWmUnitsFromSources(detailsShape, sectionData);
        if (sectionRows.length > 0) {
          hydrateWmRowsFromApi(dedupeManufacturingUnits(sectionRows as ManufacturingUnitLike[]));
        } else {
          try {
            const apiRows = await renewWmManufacturingUnitsService.listByUrn(urnNo, renewalCycleId);
            if (apiRows.length > 0) {
              hydrateWmRowsFromApi(dedupeManufacturingUnits(apiRows as ManufacturingUnitLike[]));
            }
          } catch {
            /* optional section GET */
          }
        }
      }
    } finally {
      restoreWasteAccordionState();
      setLoading(false);
      hasLoadedOnceRef.current = true;
    }
  }, [
    urnNo,
    renewalCycleId,
    detailsShape,
    hydrateWmRowsFromApi,
    restoreWasteAccordionState,
  ]);

  useEffect(() => {
    if (detailsLoading) {
      setLoading(true);
      return;
    }
    void hydrate();
  }, [hydrate, detailsLoading]);

  useEffect(() => {
    if (loading || detailsLoading) return;
    restoreWasteAccordionState();
  }, [loading, detailsLoading, restoreWasteAccordionState]);

  const rawExistingDocs = useMemo(() => {
    const fromDetails = readRenewSectionDocuments(detailsShape, quickView as Record<string, unknown>, {
      documentFormIncludes: 'process_waste',
      rowDocKeys: ['process_waste_management_documents'],
    });
    if (fromDetails.length > 0) return fromDetails;
    return readDocs(quickView);
  }, [detailsShape, quickView]);

  const visibleExistingDocs = useMemo(
    () => filterRenewVisibleDocuments(rawExistingDocs, keepDocumentIds),
    [rawExistingDocs, keepDocumentIds]
  );

  useEffect(() => {
    setKeepDocumentIds(null);
  }, [urnNo, renewalCycleId]);

  useEffect(() => {
    if (loading) return;
    setKeepDocumentIds((prev) =>
      prev === null ? collectExistingDocumentIds(rawExistingDocs) : prev
    );
  }, [loading, rawExistingDocs]);

  const refetchAfterDocumentDelete = useCallback(async () => {
    await refetchAll();
    lastHydratedKeyRef.current = '';
    await hydrate();
  }, [refetchAll, hydrate]);

  const instantDeleteWasteDocument = useCallback(
    async (documentId: number) => {
      if (!renewalCycleId?.trim()) {
        throw new Error('Renewal cycle is not loaded. Refresh the page and try again.');
      }

      const nextKeepIds = collectRenewKeepDocumentIdsAfterDelete(rawExistingDocs, documentId);
      const bundle = buildSubmitPayloads(urnNo);

      await submitRenewWasteManagement({
        urnNo,
        renewalCycleId,
        renewalType: productRenewStatus,
        details: bundle.wmImplementationDetails,
        files: [],
        existingDocumentIds: nextKeepIds,
      });
    },
    [urnNo, renewalCycleId, productRenewStatus, rawExistingDocs, buildSubmitPayloads]
  );

  const handleDocumentRemoved = useCallback(
    (documentId: number) => {
      setKeepDocumentIds((prev) => {
        const base = prev ?? collectExistingDocumentIds(rawExistingDocs);
        return base.filter((id) => id !== documentId);
      });
    },
    [rawExistingDocs]
  );

  const verifyWasteDocumentDeleted = useCallback(
    async (documentId: number): Promise<boolean> =>
      verifyRenewSectionDocumentStillPresent(
        async () => readDocs(await getRenewWasteManagement(urnNo, renewalCycleId)),
        documentId
      ),
    [urnNo, renewalCycleId]
  );

  const { deleteExistingDocument, isDeleting, deleteConfirmModal } = useRenewDocumentSoftDelete({
    urnNo,
    renewalCycleId,
    sectionKey: 'process_waste_management',
    preferSectionPostDelete: true,
    instantDeleteDocument: instantDeleteWasteDocument,
    verifyDocumentDeleted: verifyWasteDocumentDeleted,
    onDocumentRemoved: handleDocumentRemoved,
    onDeleted: refetchAfterDocumentDelete,
  });

  const handleSave = async (): Promise<boolean> => {
    if (readOnly) {
      toast.error('Renewal process forms are read-only at the current URN status.');
      return false;
    }

    if (!renewalCycleId?.trim()) {
      toast.error('Renewal cycle is not loaded. Refresh the page or complete renewal payment setup.');
      return false;
    }
    if (
      !hasAnyWasteManagementFormFieldFilled({
        wasteManagementUnits,
        wasteManagementFiles: newFiles,
        urnData: { process_waste_management_documents: visibleExistingDocs },
      })
    ) {
      toast.error(FORM_AT_LEAST_ONE_FIELD_MESSAGE);
      return false;
    }

    const validFiles = newFiles.filter(isMpWmSupportingDocAllowed);

    try {
      setSubmitting(true);
      const bundle = buildSubmitPayloads(urnNo);

      for (const id of bundle.deleteUnitIds) {
        await renewWmManufacturingUnitsService.deleteUnit(id, urnNo);
      }

      for (const payload of bundle.unitPayloads) {
        await renewWmManufacturingUnitsService.submit({
          ...payload,
          ...(renewalCycleId ? { renewalCycleId } : {}),
        });
      }

      await submitRenewWasteManagement({
        urnNo,
        renewalCycleId,
        renewalType: productRenewStatus,
        details: bundle.wmImplementationDetails,
        files: validFiles,
        existingDocumentIds: resolveRenewExistingDocumentIds(
          keepDocumentIds ?? collectExistingDocumentIds(rawExistingDocs),
          rawExistingDocs
        ),
      });

      toast.success('Waste Management saved.');
      setNewFiles([]);
      setSupportingDocsError(null);
      setKeepDocumentIds(null);
      skipHydrateOnceRef.current = true;
      await refetchAll({ silent: true });
      restoreWasteAccordionState();
      return true;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to save waste management');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={`${urnDetailsTheme.contentCard} py-10 text-center text-sm text-gray-500`}>
        Loading waste management...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`mb-6 ${urnDetailsTheme.accordionShell}`}>
        <VendorSectionHeader
          title="Waste Management - Introduction"
          icon={Recycle}
          expanded={isIntroOpen}
          onToggle={toggleIntroOpen}
        />
        {isIntroOpen ? (
          <div className="space-y-5 border-t border-[#15803d]/20 bg-white p-6 text-[15px] leading-relaxed text-gray-800">
            <div>
              <div className="font-bold text-gray-900">Intent:</div>
              <p className="mt-1.5">
                Encourage appropriate handling and disposal of hazardous and non-hazardous waste generated during
                product manufacturing, thereby reducing environmental impacts.
              </p>
            </div>
            <div>
              <div className="font-bold text-gray-900">Award of Points:</div>
              <p className="mt-2">
                Points are awarded for minimizing waste generation, implementing 3R principles (Reduce, Reuse,
                Recycle), segregating waste at source, and maximizing utilization of recyclable waste materials.
              </p>
            </div>
            <div className="overflow-x-auto border border-gray-300">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="w-[18%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700">
                      Credits
                    </th>
                    <th className="border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700">
                      Criteria
                    </th>
                    <th className="w-[30%] border border-gray-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-700">
                      Credit Points
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 text-center align-middle text-base font-semibold text-gray-900">
                      5
                    </td>
                    <td className="border border-gray-300 px-4 py-3 align-top text-lg font-medium text-gray-400">
                      Waste Management
                    </td>
                    <td className="border border-gray-300 px-4 py-3 align-middle" />
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top font-semibold text-gray-900">
                      Hazardous Waste
                    </td>
                    <td
                      rowSpan={4}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-sm leading-snug text-gray-800"
                    >
                      Points will be allotted as per the respective product standard
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top text-gray-700">
                      ≥ 5% reduction in disposal of waste per unit of production
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top text-gray-700">
                      ≥ 10% reduction in disposal of waste per unit of production
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top text-gray-700">
                      ≥ 15% reduction in disposal of waste per unit of production
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top font-semibold text-gray-900">
                      Non Hazardous Waste
                    </td>
                    <td
                      rowSpan={3}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-sm leading-snug text-gray-800"
                    >
                      Points will be allotted as per the respective product standard
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top text-gray-700">
                      ≥ 10% reduction in disposal of waste per unit of production
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top text-gray-700">
                      ≥ 20% reduction in disposal of waste per unit of production
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 align-top" />
                    <td className="border border-gray-300 px-4 py-3 align-top text-gray-700">
                      ≥ 30% reduction in disposal of waste per unit of production
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <div className="font-bold text-gray-900">Exemplary Performance:</div>
              <p className="mt-2">
                If waste disposal reduction exceeds the specified threshold limits, the product may be eligible for
                Innovation Credit as per the product-specific GreenPro standard.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <VendorWasteManagementUnitsEditor
        units={wasteManagementUnits}
        setUnits={setWasteManagementUnitsWithPersist}
        disabled={readOnly || submitting}
        onAddUnit={addWasteManagementUnit}
        onRequestDeleteUnit={(idx, unit) => {
          const label = (unit.unitName || '').trim() || `Unit ${idx + 1}`;
          setDeleteUnitConfirm({ unitId: unit.id, label });
        }}
        patchWasteManagementUnit={patchWasteManagementUnit}
        handleHazardousWasteYear1Change={handleHazardousWasteYear1Change}
        handleHazardousWasteYear2Change={handleHazardousWasteYear2Change}
        handleHazardousWasteYear3Change={handleHazardousWasteYear3Change}
        handleWasteManagementUnitNameChange={handleWasteManagementUnitNameChange}
      />

      <RenewSupportingDocumentsUpload
        urnNo={urnNo}
        sectionKey="process_waste_management"
        existingDocs={visibleExistingDocs}
        newFiles={newFiles}
        onNewFilesChange={setNewFiles}
        readOnly={readOnly}
        filesError={supportingDocsError}
        onFilesErrorChange={setSupportingDocsError}
        onDeleteExistingDocument={deleteExistingDocument}
        isExistingDocumentDeleting={isDeleting}
      />

      {deleteConfirmModal}

      <ConfirmActionModal
        open={deleteUnitConfirm !== null}
        title="Delete waste management unit?"
        description={
          deleteUnitConfirm ? (
            <>
              Remove <span className="font-semibold">&quot;{deleteUnitConfirm.label}&quot;</span> from this URN?
              Unsaved changes for this unit will be lost. Use Save &amp; Next Section on Waste Management to update
              the server.
            </>
          ) : null
        }
        confirmLabel="Delete"
        confirmVariant="danger"
        onCancel={() => setDeleteUnitConfirm(null)}
        onConfirm={() => {
          if (deleteUnitConfirm) removeWasteManagementUnit(deleteUnitConfirm.unitId);
          setDeleteUnitConfirm(null);
        }}
      />

      {!readOnly || showResubmitNextOnly ? (
        <RenewSectionFooter
          onPrevious={() => {
            router.prefetch(manufacturingTabHref);
            router.push(manufacturingTabHref);
          }}
          onPrimary={
            showResubmitNextOnly
              ? () => {
                  router.prefetch(innovationTabHref);
                  router.push(innovationTabHref);
                }
              : async () => {
                  router.prefetch(innovationTabHref);
                  const saved = await handleSave();
                  if (saved) {
                    router.push(innovationTabHref);
                  }
                }
          }
          primaryLabel={showResubmitNextOnly ? 'Next Section' : 'Save & Next Section'}
          primaryLoading={showResubmitNextOnly ? false : submitting}
        />
      ) : null}
    </div>
  );
}
