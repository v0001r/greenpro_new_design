'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Cloud, Droplets, Zap } from 'lucide-react';
import VendorSectionHeader from '@/components/urn-details/VendorSectionHeader';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import RenewSectionFooter from '@/components/renew-process/RenewSectionFooter';
import toast from 'react-hot-toast';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { RenewSupportingDocumentsUpload } from '@/components/renew-process/RenewSupportingDocumentsUpload';
import { useRenewDocumentSoftDelete } from '@/hooks/useRenewDocumentSoftDelete';
import { VendorManufacturingUnitsEditor } from '@/components/manufacturing/VendorManufacturingUnitsEditor';
import { useRenewalContext } from '@/context/RenewalContext';
import { useVendorManufacturingUnits } from '@/hooks/useVendorManufacturingUnits';
import { isMpWmSupportingDocAllowed } from '@/lib/mpWmSupportingDocumentUpload';
import { dedupeManufacturingUnits, type ManufacturingUnitLike } from '@/lib/processManufacturingAggregate';
import { coerceMpUnitDbId, isMpUnitSaveCandidate, makeManufacturingUnit } from '@/lib/manufacturingProcessUnitModel';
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
  readProcessFieldFromDetails,
  readRenewSectionDocuments,
  type RenewDetailsShape,
} from '@/lib/renew/renewDetailsExtract';
import { toRenewDetailsShape } from '@/services/renew/renewUrnDetails.service';
import { renewMpManufacturingUnitsService } from '@/services/renew/renewMpManufacturingUnits.service';
import {
  collectExistingDocumentIds,
  getRenewManufacturing,
  resolveRenewExistingDocumentIds,
  submitRenewManufacturing,
} from '@/services/renew/renewProcessSections.service';
import {
  applyRenewUnitsOpenMap,
  mergeRenewUnitsHydrationWithStoredOpenState,
  wrapRenewUnitsSetter,
} from '@/lib/renew/renewAccordionSessionState';
import { mapMpApiRowsToUnitRows } from '@/lib/manufacturingProcessUnitModel';
import { useRenewIntroMapAccordion } from '@/lib/renew/useRenewAccordionState';

const RENEW_MP_UNITS_SECTION_KEY = 'mp';
const RENEW_MP_INTROS_SECTION_KEY = 'mp-intros';

function readDocs(source: unknown): Array<Record<string, unknown>> {
  if (!source || typeof source !== 'object') return [];
  const rec = source as Record<string, unknown>;
  const docs = rec.all_renew_product_documents ?? rec.process_manufacturing_documents ?? rec.documents;
  if (!Array.isArray(docs)) return [];
  return docs.filter((doc) => {
    const form = String((doc as Record<string, unknown>).documentForm ?? '').toLowerCase();
    return form.includes('process_manufacturing');
  }) as Array<Record<string, unknown>>;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

type ManufacturingIntroKey = 'energy' | 'water' | 'renewable';

const DEFAULT_MANUFACTURING_OPEN_INTROS = {
  energy: false,
  water: false,
  renewable: false,
} as const satisfies Record<ManufacturingIntroKey, boolean>;

function readMpUnitsFromSources(detailsShape: RenewDetailsShape | null, sectionData?: Record<string, unknown>): {
  rawRows: unknown[];
  portableWaterDemand: string;
  rainWaterHarvesting: string;
} {
  const row = getRenewDetailsPrimaryRow(detailsShape);
  const fromRow =
    row?.process_mp_manufacturing_units ??
    row?.process_renew_mp_manufacturing_units;
  const fromRoot =
    detailsShape?.rawRoot?.process_mp_manufacturing_units ??
    detailsShape?.rawRoot?.process_renew_mp_manufacturing_units;
  const fromSection =
    sectionData?.process_mp_manufacturing_units ??
    sectionData?.process_renew_mp_manufacturing_units;

  const candidates = [fromRow, fromRoot, fromSection].find((v) => Array.isArray(v) && v.length > 0);
  const rawRows = Array.isArray(candidates) ? candidates : [];

  const pm = (row?.process_manufacturing ?? sectionData?.process_manufacturing) as Record<string, unknown> | undefined;

  return {
    rawRows,
    portableWaterDemand: readString(pm?.portableWaterDemand ?? pm?.portable_water_demand),
    rainWaterHarvesting: readString(pm?.rainWaterHarvesting ?? pm?.rain_water_harvesting),
  };
}

export default function RenewManufacturingTab() {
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
  const readOnly = resolveRenewProcessTabReadOnly(urnStatus, vendorTabReviewGuidance, 'manufacturing');
  const showResubmitNextOnly = renewTabShowsResubmitNextOnly(
    urnStatus,
    vendorTabReviewGuidance,
    'manufacturing'
  );
  const productPerformanceTabHref = `/renew-process/${encodeURIComponent(urnNo)}/product-performance`;
  const wasteManagementTabHref = `/renew-process/${encodeURIComponent(urnNo)}/waste-management`;

  const detailsShape = useMemo(() => toRenewDetailsShape(urnDetails), [urnDetails]);

  const {
    manufacturingUnits,
    setManufacturingUnits,
    patchManufacturingUnit,
    handleEcdYear1Change,
    handleEcdYear2Change,
    handleEcdYear3Change,
    handleManufacturingUnitNameChange,
    removeManufacturingUnit,
    buildSubmitPayloads,
    setRawServerMpRows,
    dropRawServerMpUnitByDbId,
  } = useVendorManufacturingUnits();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingUnit, setDeletingUnit] = useState(false);
  const skipUnitsPersistRef = useRef(false);
  const accordionScope = useMemo(
    () => ({ sectionKey: RENEW_MP_UNITS_SECTION_KEY, urnNo, renewalCycleId }),
    [urnNo, renewalCycleId]
  );
  const introScope = useMemo(
    () => ({ sectionKey: RENEW_MP_INTROS_SECTION_KEY, urnNo, renewalCycleId }),
    [urnNo, renewalCycleId]
  );
  const { openMap: openIntros, toggleIntro, restoreIntros } = useRenewIntroMapAccordion(
    introScope,
    DEFAULT_MANUFACTURING_OPEN_INTROS
  );
  const setManufacturingUnitsWithPersist = useMemo(
    () => wrapRenewUnitsSetter(setManufacturingUnits, accordionScope, skipUnitsPersistRef),
    [setManufacturingUnits, accordionScope]
  );
  const [beyondTheFenceInitiatives, setBeyondTheFenceInitiatives] = useState('');
  const [portableWaterDemand, setPortableWaterDemand] = useState('');
  const [rainWaterHarvesting, setRainWaterHarvesting] = useState('');
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [keepDocumentIds, setKeepDocumentIds] = useState<number[] | null>(null);
  const [supportingDocsError, setSupportingDocsError] = useState<string | null>(null);
  const [deleteUnitConfirm, setDeleteUnitConfirm] = useState<{ unitId: string; label: string } | null>(null);
  const lastHydratedKeyRef = useRef('');
  const skipHydrateOnceRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);

  const hydrateMpRowsFromApi = useCallback(
    (rawRows: unknown[]) => {
      setRawServerMpRows(rawRows);
      const mapped = mapMpApiRowsToUnitRows(
        dedupeManufacturingUnits(rawRows as ManufacturingUnitLike[])
      );
      skipUnitsPersistRef.current = true;
      setManufacturingUnits(
        mergeRenewUnitsHydrationWithStoredOpenState(
          urnNo,
          RENEW_MP_UNITS_SECTION_KEY,
          mapped,
          renewalCycleId
        )
      );
      skipUnitsPersistRef.current = false;
    },
    [urnNo, renewalCycleId, setRawServerMpRows, setManufacturingUnits]
  );

  const restoreManufacturingAccordionState = useCallback(() => {
    skipUnitsPersistRef.current = true;
    setManufacturingUnits((prev) =>
      applyRenewUnitsOpenMap(urnNo, RENEW_MP_UNITS_SECTION_KEY, prev, renewalCycleId)
    );
    restoreIntros();
    skipUnitsPersistRef.current = false;
  }, [urnNo, renewalCycleId, setManufacturingUnits, restoreIntros]);

  const hydrate = useCallback(async () => {
    if (skipHydrateOnceRef.current) {
      skipHydrateOnceRef.current = false;
      restoreManufacturingAccordionState();
      return;
    }

    const fromDetails = readProcessFieldFromDetails(detailsShape, 'process_manufacturing', [
      'beyondTheFenceInitiatives',
      'measuresImplemented',
    ]);

    const { rawRows: initialRows, portableWaterDemand: pwd, rainWaterHarvesting: rwh } =
      readMpUnitsFromSources(detailsShape);

    const hydrationKey = `${urnNo}|${fromDetails ?? ''}|${initialRows.length}|${pwd}|${rwh}`;
    if (lastHydratedKeyRef.current === hydrationKey) {
      restoreManufacturingAccordionState();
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
        hydrateMpRowsFromApi(initialRows);
      }

      if (pwd) setPortableWaterDemand(pwd);
      if (rwh) setRainWaterHarvesting(rwh);

      if (fromDetails) {
        setBeyondTheFenceInitiatives(fromDetails);
      } else {
        try {
          sectionData = await getRenewManufacturing(urnNo, renewalCycleId);
          setBeyondTheFenceInitiatives(
            readString(sectionData.beyondTheFenceInitiatives) ||
              readString(sectionData.measuresImplemented) ||
              readString(sectionData.details)
          );
        } catch {
          const qv = (quickView ?? {}) as Record<string, unknown>;
          setBeyondTheFenceInitiatives(readString(qv.beyondTheFenceInitiatives));
        }
      }

      const { rawRows: sectionRows, portableWaterDemand: pwd2, rainWaterHarvesting: rwh2 } =
        readMpUnitsFromSources(detailsShape, sectionData);

      if (sectionRows.length > 0 && initialRows.length === 0) {
        hydrateMpRowsFromApi(sectionRows);
      }

      if (initialRows.length === 0 && sectionRows.length === 0) {
        try {
          const apiRows = await renewMpManufacturingUnitsService.listByUrn(urnNo, renewalCycleId);
          if (apiRows.length > 0) {
            hydrateMpRowsFromApi(apiRows);
          }
        } catch {
          /* optional section GET */
        }
      }

      if (!pwd && pwd2) setPortableWaterDemand(pwd2);
      if (!rwh && rwh2) setRainWaterHarvesting(rwh2);
    } finally {
      restoreManufacturingAccordionState();
      setLoading(false);
      hasLoadedOnceRef.current = true;
    }
  }, [
    urnNo,
    renewalCycleId,
    quickView,
    detailsShape,
    hydrateMpRowsFromApi,
    restoreManufacturingAccordionState,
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
    restoreManufacturingAccordionState();
  }, [loading, detailsLoading, restoreManufacturingAccordionState]);

  const rawExistingDocs = useMemo(() => {
    const fromDetails = readRenewSectionDocuments(detailsShape, quickView as Record<string, unknown>, {
      documentFormIncludes: 'process_manufacturing',
      rowDocKeys: ['process_manufacturing_documents'],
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

  const instantDeleteManufacturingDocument = useCallback(
    async (documentId: number) => {
      if (!renewalCycleId?.trim()) {
        throw new Error('Renewal cycle is not loaded. Refresh the page and try again.');
      }

      const nextKeepIds = collectRenewKeepDocumentIdsAfterDelete(rawExistingDocs, documentId);
      const bundle = buildSubmitPayloads(urnNo, {
        beyondTheFenceInitiatives: beyondTheFenceInitiatives.trim(),
        portableWaterDemand,
        rainWaterHarvesting,
        files: [],
      });

      await submitRenewManufacturing({
        urnNo,
        renewalCycleId,
        renewalType: productRenewStatus,
        details: beyondTheFenceInitiatives.trim(),
        portableWaterDemand: bundle.processManufacturing.portableWaterDemand,
        rainWaterHarvesting: bundle.processManufacturing.rainWaterHarvesting,
        totalEnergyConsumption: bundle.processManufacturing.totalEnergyConsumption,
        files: [],
        existingDocumentIds: nextKeepIds,
      });
    },
    [
      urnNo,
      renewalCycleId,
      productRenewStatus,
      rawExistingDocs,
      beyondTheFenceInitiatives,
      portableWaterDemand,
      rainWaterHarvesting,
      buildSubmitPayloads,
    ]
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

  const verifyManufacturingDocumentDeleted = useCallback(
    async (documentId: number): Promise<boolean> =>
      verifyRenewSectionDocumentStillPresent(
        async () => readDocs(await getRenewManufacturing(urnNo, renewalCycleId)),
        documentId
      ),
    [urnNo, renewalCycleId]
  );

  const confirmDeleteManufacturingUnit = useCallback(async () => {
    if (!deleteUnitConfirm) return;

    const unit = manufacturingUnits.find((u) => u.id === deleteUnitConfirm.unitId);
    const dbId = unit ? coerceMpUnitDbId(unit.processMpManufacturingUnitId) : undefined;

    try {
      setDeletingUnit(true);
      if (dbId != null) {
        await renewMpManufacturingUnitsService.deleteUnit(dbId, urnNo);
        dropRawServerMpUnitByDbId(dbId);
      }
      removeManufacturingUnit(deleteUnitConfirm.unitId);
      toast.success(dbId != null ? 'Manufacturing unit deleted.' : 'Manufacturing unit removed.');
      setDeleteUnitConfirm(null);
      if (dbId != null) {
        lastHydratedKeyRef.current = '';
        await refetchAll();
        await hydrate();
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to delete manufacturing unit');
    } finally {
      setDeletingUnit(false);
    }
  }, [
    deleteUnitConfirm,
    manufacturingUnits,
    urnNo,
    dropRawServerMpUnitByDbId,
    removeManufacturingUnit,
    refetchAll,
    hydrate,
  ]);

  const { deleteExistingDocument, isDeleting, deleteConfirmModal } = useRenewDocumentSoftDelete({
    urnNo,
    renewalCycleId,
    sectionKey: 'process_manufacturing',
    preferSectionPostDelete: true,
    instantDeleteDocument: instantDeleteManufacturingDocument,
    verifyDocumentDeleted: verifyManufacturingDocumentDeleted,
    onDocumentRemoved: handleDocumentRemoved,
    onDeleted: refetchAfterDocumentDelete,
  });

  const handleSave = async (): Promise<boolean> => {
    if (readOnly) {
      toast.error('Renewal process forms are read-only at the current URN status.');
      return false;
    }

    const hasUnitData = manufacturingUnits.some(isMpUnitSaveCandidate);

    if (!renewalCycleId?.trim()) {
      toast.error('Renewal cycle is not loaded. Refresh the page or complete renewal payment setup.');
      return false;
    }
    if (!beyondTheFenceInitiatives.trim() && newFiles.length === 0 && !hasUnitData) {
      toast.error('Add details, manufacturing unit data, or upload at least one document.');
      return false;
    }

    const validFiles = newFiles.filter(isMpWmSupportingDocAllowed);

    try {
      setSubmitting(true);
      const bundle = buildSubmitPayloads(urnNo, {
        beyondTheFenceInitiatives: beyondTheFenceInitiatives.trim(),
        portableWaterDemand,
        rainWaterHarvesting,
        files: validFiles,
      });

      for (const id of bundle.deleteUnitIds) {
        await renewMpManufacturingUnitsService.deleteUnit(id, urnNo);
      }

      for (let i = 0; i < bundle.unitPayloads.length; i += 1) {
        const unit = manufacturingUnits[i];
        const payload = bundle.unitPayloads[i];
        if (!unit || !payload || !isMpUnitSaveCandidate(unit)) continue;
        await renewMpManufacturingUnitsService.submit({
          ...payload,
          ...(renewalCycleId ? { renewalCycleId } : {}),
        });
      }

      await submitRenewManufacturing({
        urnNo,
        renewalCycleId,
        renewalType: productRenewStatus,
        details: beyondTheFenceInitiatives.trim(),
        portableWaterDemand: bundle.processManufacturing.portableWaterDemand,
        rainWaterHarvesting: bundle.processManufacturing.rainWaterHarvesting,
        totalEnergyConsumption: bundle.processManufacturing.totalEnergyConsumption,
        files: validFiles,
        existingDocumentIds: resolveRenewExistingDocumentIds(
          keepDocumentIds ?? collectExistingDocumentIds(rawExistingDocs),
          rawExistingDocs
        ),
      });

      toast.success('Manufacturing Process saved.');
      setNewFiles([]);
      setSupportingDocsError(null);
      setKeepDocumentIds(null);
      skipHydrateOnceRef.current = true;
      await refetchAll({ silent: true });
      restoreManufacturingAccordionState();
      return true;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to save manufacturing process');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const deleteUnitModal = (
    <ConfirmActionModal
      open={deleteUnitConfirm !== null}
      overlayClassName="z-[250]"
      title="Delete manufacturing unit?"
      description={
        deleteUnitConfirm ? (
          <>
            Remove <span className="font-semibold">&quot;{deleteUnitConfirm.label}&quot;</span> from this renewal?
            {manufacturingUnits.find((u) => u.id === deleteUnitConfirm.unitId)?.processMpManufacturingUnitId
              ? ' This unit will be deleted from the server immediately.'
              : ' This unsaved unit will be removed from the form.'}
          </>
        ) : null
      }
      confirmLabel="Delete"
      confirmVariant="danger"
      isLoading={deletingUnit}
      loadingConfirmLabel="Deleting..."
      closeOnBackdropClick={!deletingUnit}
      onCancel={() => {
        if (deletingUnit) return;
        setDeleteUnitConfirm(null);
      }}
      onConfirm={() => void confirmDeleteManufacturingUnit()}
    />
  );

  if (loading) {
    return (
      <>
        <div className={`${urnDetailsTheme.contentCard} py-10 text-center text-sm text-gray-500`}>
          Loading manufacturing process...
        </div>
        {deleteConfirmModal}
        {deleteUnitModal}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`mb-6 ${urnDetailsTheme.accordionShell}`}>
        <VendorSectionHeader
          title="Energy Efficiency - Introduction"
          icon={Zap}
          expanded={openIntros.energy}
          onToggle={() => toggleIntro('energy')}
        />
        {openIntros.energy ? (
          <div className="space-y-5 border-t border-[#15803d]/20 bg-white p-6 text-[15px] leading-relaxed text-gray-800">
            <div>
              <div className="font-bold text-gray-900">Intent:</div>
              <p className="mt-1.5">
                Enhance energy efficiency in the manufacturing process of the product, to reduce environmental impacts.
              </p>
            </div>
            <div>
              <div className="font-bold text-gray-900">Award of Points:</div>
              <p className="mt-2">
                Establish specific energy consumption of the plant and monitor it on a continuous basis. Eg: specific
                electrical energy consumption in kWh / Tonne of product produced and specific thermal energy
                consumption in kCal / Tonne of product produced.
              </p>
              <p className="mt-3">
                Implement projects for improving energy efficiency in the process, various equipment and recovery of
                waste heat for improving internal power generation and reducing the specific energy consumption of the
                plant. Carryout energy benchmarking at national and international level.
              </p>
              <p className="mt-3">
                Provide the annual energy consumption details for last three years. In case of multiple plants,
                evaluation will be done based on the weighted average of specific energy consumption.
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
                      4
                    </td>
                    <td className="border border-gray-300 px-4 py-3 align-top">Manufacturing Process</td>
                    <td className="border border-gray-300 px-4 py-3 align-middle" />
                  </tr>
                  <tr>
                    <td
                      rowSpan={8}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-base font-semibold text-gray-900"
                    >
                      Credit 4.1
                    </td>
                    <td className="border border-gray-300 px-4 py-3 font-bold text-gray-900">
                      Energy Efficiency
                    </td>
                    <td
                      rowSpan={8}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-sm leading-snug text-gray-800"
                    >
                      Points will be allotted as per the respective product standard
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific energy consumption &ge; 5%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific energy consumption &ge; 10%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific energy consumption &ge; 15%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 text-left font-semibold text-gray-800">
                      (OR)
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 font-bold text-gray-900">
                      Energy Benchmarking
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      National benchmarking &ndash; Among top 5 companies
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      International benchmarking &ndash; Among top 10 companies
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>

      <div className={`mb-6 ${urnDetailsTheme.accordionShell}`}>
        <VendorSectionHeader
          title="Water Efficiency - Introduction"
          icon={Droplets}
          expanded={openIntros.water}
          onToggle={() => toggleIntro('water')}
        />
        {openIntros.water ? (
          <div className="space-y-5 border-t border-[#15803d]/20 bg-white p-6 text-[15px] leading-relaxed text-gray-800">
            <div>
              <div className="font-bold text-gray-900">Intent:</div>
              <p className="mt-1.5">
                Incorporate water efficiency measures in the manufacturing process to reduce potable water
                consumption and implement measures to benefit the society at large.
              </p>
            </div>
            <div>
              <div className="font-bold text-gray-900">Award of Points:</div>
              <p className="mt-2">
                Implement water efficient measures & technologies and recycle* waste water generated from the
                plant to reduce the fresh water consumption.
              </p>
              <p className="mt-3">
                Harvest or capture minimum of 95% of rainwater runoff from roof & non roof areas of the
                manufacturing facility.
              </p>
              <p className="mt-3">
                Implement measures for improving the availability of portable water beyond the fence for the
                benefit of the local community.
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
                      4
                    </td>
                    <td className="border border-gray-300 px-4 py-3 align-top">Manufacturing Process</td>
                    <td className="border border-gray-300 px-4 py-3 align-middle" />
                  </tr>
                  <tr>
                    <td
                      rowSpan={11}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-base font-semibold text-gray-900"
                    >
                      Credit 4.2
                    </td>
                    <td className="border border-gray-300 px-4 py-3 font-bold text-gray-900">
                      Water Efficiency
                    </td>
                    <td
                      rowSpan={9}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-sm leading-snug text-gray-800"
                    >
                      Points will be allotted as per the respective product standard
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific water consumption &ge; 5%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific water consumption &ge; 10%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific water consumption &ge; 15%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Reduction in specific water consumption &ge; 20%
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 text-left font-semibold text-gray-800">
                      (OR)
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3 font-bold text-gray-900">Benchmarking</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      National benchmarking &ndash; Among top 5 companies
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      International benchmarking &ndash; Among top 10 companies
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      Implementation of Rainwater Harvesting
                    </td>
                    <td className="border border-gray-300 px-4 py-3 text-center align-middle font-semibold text-gray-900">
                      1
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">Beyond the fence initiatives</td>
                    <td className="border border-gray-300 px-4 py-3 text-center align-middle font-semibold text-gray-900">
                      1
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-sm leading-relaxed text-gray-700">
              *Recycling of water can be factored into the reduction in specific water consumption
            </p>
            <div>
              <div className="font-bold text-gray-900">Exemplary Performance:</div>
              <p className="mt-2">
                This credit is eligible for exemplary performance under Innovation, if the facility achieves the
                status of &apos;Zero Liquid Discharge&apos; / the reduction in specific water consumption exceeded the
                threshold provided above.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <div className={`mb-6 ${urnDetailsTheme.accordionShell}`}>
        <VendorSectionHeader
          title="Renewable Energy - Introduction"
          icon={Cloud}
          expanded={openIntros.renewable}
          onToggle={() => toggleIntro('renewable')}
        />
        {openIntros.renewable ? (
          <div className="space-y-5 border-t border-[#15803d]/20 bg-white p-6 text-[15px] leading-relaxed text-gray-800">
            <div>
              <div className="font-bold text-gray-900">Intent:</div>
              <p className="mt-1.5">
                Encourage the use of onsite and off-site renewable energy sources to reduce the dependence on
                fossil fuels and their associated environmental impacts
              </p>
            </div>
            <div>
              <div className="font-bold text-gray-900">Award of Points:</div>
              <p className="mt-2">
                Install onsite and off-site renewable energy system to offset energy generated by burning fossil
                fuels.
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
                      4
                    </td>
                    <td className="border border-gray-300 px-4 py-3 align-top">Manufacturing Process</td>
                    <td className="border border-gray-300 px-4 py-3 align-middle" />
                  </tr>
                  <tr>
                    <td
                      rowSpan={5}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-base font-semibold text-gray-900"
                    >
                      Credit 4.3
                    </td>
                    <td className="border border-gray-300 px-4 py-3 font-bold text-gray-900">Renewable Energy</td>
                    <td
                      rowSpan={5}
                      className="border border-gray-300 px-4 py-3 text-center align-middle text-sm leading-snug text-gray-800"
                    >
                      Points will be allotted as per the respective product standard
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">
                      On-site and offsite renewable energy for meeting their energy requirements
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">&ge; 5% of annual energy consumption</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">&ge; 10% of annual energy consumption</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-3">&ge; 15% of annual energy consumption</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div>
              <div className="font-bold text-gray-900">Exemplary Performance:</div>
              <p className="mt-2">
                This credit is eligible for exemplary performance under Innovation, if the facility achieves the
                status of &apos;Zero Liquid Discharge&apos; / the reduction in specific water consumption exceeded the
                threshold provided above.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <VendorManufacturingUnitsEditor
        units={manufacturingUnits}
        setUnits={setManufacturingUnitsWithPersist}
        disabled={readOnly || submitting}
        onAddUnit={() => {
          setManufacturingUnitsWithPersist((prev) => [...prev, makeManufacturingUnit()]);
        }}
        onRequestDeleteUnit={(idx, unit) => {
          const label = (unit.unitName || '').trim() || `Unit ${idx + 1}`;
          setDeleteUnitConfirm({ unitId: unit.id, label });
        }}
        patchManufacturingUnit={patchManufacturingUnit}
        handleEcdYear1Change={handleEcdYear1Change}
        handleEcdYear2Change={handleEcdYear2Change}
        handleEcdYear3Change={handleEcdYear3Change}
        handleManufacturingUnitNameChange={handleManufacturingUnitNameChange}
      />

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-700">
          Provide the details of the beyond the fence initiatives implemented by the company.
        </label>
        <textarea
          value={beyondTheFenceInitiatives}
          disabled={readOnly}
          onChange={(e) => setBeyondTheFenceInitiatives(e.target.value)}
          rows={6}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm disabled:bg-gray-50"
          placeholder="Describe manufacturing initiatives, conservation measures, and outcomes..."
        />
      </div>

      <RenewSupportingDocumentsUpload
        urnNo={urnNo}
        sectionKey="process_manufacturing"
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
      {deleteUnitModal}

      {!readOnly || showResubmitNextOnly ? (
        <RenewSectionFooter
          onPrevious={() => {
            router.prefetch(productPerformanceTabHref);
            router.push(productPerformanceTabHref);
          }}
          onPrimary={
            showResubmitNextOnly
              ? () => {
                  router.prefetch(wasteManagementTabHref);
                  router.push(wasteManagementTabHref);
                }
              : async () => {
                  router.prefetch(wasteManagementTabHref);
                  const saved = await handleSave();
                  if (saved) {
                    router.push(wasteManagementTabHref);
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
