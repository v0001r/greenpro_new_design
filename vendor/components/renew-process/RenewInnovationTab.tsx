'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lightbulb } from 'lucide-react';
import toast from 'react-hot-toast';
import VendorSectionHeader from '@/components/urn-details/VendorSectionHeader';
import { urnDetailsTheme } from '@/components/urn-details/urnDetailsTheme';
import RenewSectionFooter from '@/components/renew-process/RenewSectionFooter';
import { RenewSupportingDocumentsUpload } from '@/components/renew-process/RenewSupportingDocumentsUpload';
import { useRenewDocumentSoftDelete } from '@/hooks/useRenewDocumentSoftDelete';
import { useRenewalContext } from '@/context/RenewalContext';
import { isMpWmSupportingDocAllowed } from '@/lib/mpWmSupportingDocumentUpload';
import {
  collectRenewKeepDocumentIdsAfterDelete,
  filterRenewVisibleDocuments,
} from '@/lib/renew/renewDocumentKeepList';
import { verifyRenewSectionDocumentStillPresent } from '@/lib/renew/renewDocumentVerify';
import {
  renewTabShowsResubmitNextOnly,
  resolveRenewProcessTabReadOnly,
} from '@/lib/renew/renewTabResubmit';
import { readProcessFieldFromDetails, readRenewSectionDocuments } from '@/lib/renew/renewDetailsExtract';
import { toRenewDetailsShape } from '@/services/renew/renewUrnDetails.service';
import {
  collectExistingDocumentIds,
  getRenewInnovation,
  resolveRenewExistingDocumentIds,
  submitRenewInnovation,
} from '@/services/renew/renewProcessSections.service';
import { useRenewIntroAccordion } from '@/lib/renew/useRenewAccordionState';

const RENEW_INNOVATION_SECTION_KEY = 'innovation';

function readDocs(source: unknown): Array<Record<string, unknown>> {
  if (!source || typeof source !== 'object') return [];
  const rec = source as Record<string, unknown>;
  const docs = rec.all_renew_product_documents ?? rec.process_innovation_documents ?? rec.documents;
  if (!Array.isArray(docs)) return [];
  return docs.filter((doc) => {
    const form = String((doc as Record<string, unknown>).documentForm ?? '').toLowerCase();
    return form.includes('process_innovation') || form.includes('innovation');
  }) as Array<Record<string, unknown>>;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export default function RenewInnovationTab() {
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
  const readOnly = resolveRenewProcessTabReadOnly(urnStatus, vendorTabReviewGuidance, 'innovation');
  const showResubmitNextOnly = renewTabShowsResubmitNextOnly(
    urnStatus,
    vendorTabReviewGuidance,
    'innovation'
  );
  const wasteManagementTabHref = `/renew-process/${encodeURIComponent(urnNo)}/waste-management`;
  const quickViewTabHref = `/renew-process/${encodeURIComponent(urnNo)}/quick-view`;
  const detailsShape = useMemo(() => toRenewDetailsShape(urnDetails), [urnDetails]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { isOpen: isIntroOpen, toggleIntro: toggleIntroOpen, restoreIntro } = useRenewIntroAccordion({
    sectionKey: RENEW_INNOVATION_SECTION_KEY,
    urnNo,
    renewalCycleId,
  });
  const [details, setDetails] = useState('');
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [keepDocumentIds, setKeepDocumentIds] = useState<number[] | null>(null);
  const [supportingDocsError, setSupportingDocsError] = useState<string | null>(null);
  const skipHydrateOnceRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);

  const hydrate = useCallback(async () => {
    if (skipHydrateOnceRef.current) {
      skipHydrateOnceRef.current = false;
      restoreIntro();
      return;
    }
    if (detailsLoading) return;

    const showPageLoader = !hasLoadedOnceRef.current;
    if (showPageLoader) setLoading(true);
    try {
      const fromDetails = readProcessFieldFromDetails(detailsShape, 'process_innovation', [
        'innovationImplementationDetails',
        'innovationDetails',
      ]);
      if (fromDetails) {
        setDetails(fromDetails);
        return;
      }

      const data = await getRenewInnovation(urnNo, renewalCycleId);
      setDetails(
        readString(data.innovationImplementationDetails) ||
          readString(data.innovationDetails) ||
          readString(data.details)
      );
    } catch {
      const qv = (quickView ?? {}) as Record<string, unknown>;
      setDetails(readString(qv.innovationImplementationDetails) || readString(qv.innovationDetails));
    } finally {
      restoreIntro();
      setLoading(false);
      hasLoadedOnceRef.current = true;
    }
  }, [urnNo, renewalCycleId, quickView, detailsShape, detailsLoading, restoreIntro]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const rawExistingDocs = useMemo(() => {
    const fromDetails = readRenewSectionDocuments(detailsShape, quickView as Record<string, unknown>, {
      documentFormIncludes: 'innovation',
      rowDocKeys: ['process_innovation_documents'],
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
    await hydrate();
  }, [refetchAll, hydrate]);

  const instantDeleteInnovationDocument = useCallback(
    async (documentId: number) => {
      if (!renewalCycleId?.trim()) {
        throw new Error('Renewal cycle is not loaded. Refresh the page and try again.');
      }

      const nextKeepIds = collectRenewKeepDocumentIdsAfterDelete(rawExistingDocs, documentId);

      await submitRenewInnovation({
        urnNo,
        renewalCycleId,
        renewalType: productRenewStatus,
        details: details.trim(),
        files: [],
        existingDocumentIds: nextKeepIds,
      });
    },
    [urnNo, renewalCycleId, productRenewStatus, rawExistingDocs, details]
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

  const verifyInnovationDocumentDeleted = useCallback(
    async (documentId: number): Promise<boolean> =>
      verifyRenewSectionDocumentStillPresent(
        async () => readDocs(await getRenewInnovation(urnNo, renewalCycleId)),
        documentId
      ),
    [urnNo, renewalCycleId]
  );

  const { deleteExistingDocument, isDeleting, deleteConfirmModal } = useRenewDocumentSoftDelete({
    urnNo,
    renewalCycleId,
    sectionKey: 'process_innovation',
    preferSectionPostDelete: true,
    instantDeleteDocument: instantDeleteInnovationDocument,
    verifyDocumentDeleted: verifyInnovationDocumentDeleted,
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
    if (!details.trim() && newFiles.length === 0) {
      toast.error('Add innovation details or upload at least one document.');
      return false;
    }
    const validFiles = newFiles.filter(isMpWmSupportingDocAllowed);

    try {
      setSubmitting(true);
      await submitRenewInnovation({
        urnNo,
        renewalCycleId,
        renewalType: productRenewStatus,
        details: details.trim(),
        files: validFiles,
        existingDocumentIds: resolveRenewExistingDocumentIds(
          keepDocumentIds ?? collectExistingDocumentIds(rawExistingDocs),
          rawExistingDocs
        ),
      });
      toast.success('Innovation saved.');
      setNewFiles([]);
      setSupportingDocsError(null);
      setKeepDocumentIds(null);
      skipHydrateOnceRef.current = true;
      await refetchAll({ silent: true });
      restoreIntro();
      return true;
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } }; message?: string };
      toast.error(err.response?.data?.message || err.message || 'Failed to save innovation');
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={`${urnDetailsTheme.contentCard} py-10 text-center text-sm text-gray-500`}>
        Loading innovation...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`mb-6 ${urnDetailsTheme.accordionShell}`}>
        <VendorSectionHeader
          title="Product Innovation - Introduction"
          icon={Lightbulb}
          expanded={isIntroOpen}
          onToggle={() => setIsIntroOpen((prev) => !prev)}
        />
        {isIntroOpen ? (
          <div className="space-y-6 border-t border-[#15803d]/20 bg-white p-6">
            <div className="space-y-3 text-gray-700">
              <div className="font-semibold">Intent:</div>
              <div>
                Recognize initiatives that are not addressed in this certification system but have a profound impact in
                protecting the environment
              </div>

              <div className="font-semibold mt-4">Award of Points</div>
              <div>
                As part of the credit, the product manufacturer can apply for maximum five innovative measures. If the
                implemented measures meet any one of the following criteria that can be considered as an innovative measure:
              </div>
              <ul className="list-disc list-inside ml-4 space-y-2">
                <li>Achieve significant and measurable environmental performance using a strategy not addressed in the GreenPro standard</li>
                <li>Any measure exceeding the threshold of the credits that are applicable for exemplary performance</li>
                <li>Receipt of Ecolabels, Awards & Accolades related to environment and sustainability</li>
              </ul>

              <div className="font-semibold mt-4">Credits</div>
              <div className="w-full overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse border border-gray-200 bg-white text-left text-sm text-slate-700">
                  <thead>
                    <tr className="bg-white">
                      <th className="border border-gray-200 px-5 py-4 font-semibold uppercase tracking-wide text-slate-700 w-[12%] align-top">
                        Credits
                      </th>
                      <th className="border border-gray-200 px-5 py-4 font-semibold uppercase tracking-wide text-slate-700 align-top">
                        Criteria
                      </th>
                      <th className="border border-gray-200 px-5 py-4 font-semibold uppercase tracking-wide text-slate-700 w-[14%] align-top">
                        Credit points
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-white">
                      <td className="border border-gray-200 px-5 py-4 align-top">8</td>
                      <td className="border border-gray-200 px-5 py-4 align-top">Innovation</td>
                      <td className="border border-gray-200 px-5 py-4 align-top">&nbsp;</td>
                    </tr>
                    <tr className="bg-white">
                      <td className="border border-gray-200 px-5 py-4 align-top">Credit 8.1</td>
                      <td className="border border-gray-200 px-5 py-4 align-top">
                        <span className="block">
                          • Achieve significant and measurable environmental performance using a strategy not addressed in
                          the GreenPro standard
                        </span>
                        <span className="mt-2 block">
                          • Any measure exceeding the threshold of the credits that are applicable for exemplary
                          performance
                        </span>
                      </td>
                      <td className="border border-gray-200 px-5 py-4 align-top">4</td>
                    </tr>
                    <tr className="bg-white">
                      <td className="border border-gray-200 px-5 py-4 align-top">Credit 8.2</td>
                      <td className="border border-gray-200 px-5 py-4 align-top">
                        Other credentials or other international ecolabels, awards and accolades
                      </td>
                      <td className="border border-gray-200 px-5 py-4 align-top">1</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className={`${urnDetailsTheme.contentCard} space-y-4`}>
          <div className="text-sm text-gray-600">
            Optionally provide the details of innovative measures implemented at any stage of the life cycle which are meeting the criteria.
          </div>

          <textarea
            value={details}
            disabled={readOnly}
            onChange={(e) => setDetails(e.target.value)}
            rows={8}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
            placeholder="Innovation implementation details..."
          />
      </div>

      <div className={urnDetailsTheme.contentCard}>
        <RenewSupportingDocumentsUpload
          urnNo={urnNo}
          sectionKey="process_innovation"
          existingDocs={visibleExistingDocs}
          newFiles={newFiles}
          onNewFilesChange={setNewFiles}
          readOnly={readOnly}
          filesError={supportingDocsError}
          onFilesErrorChange={setSupportingDocsError}
          onDeleteExistingDocument={deleteExistingDocument}
          isExistingDocumentDeleting={isDeleting}
        />
      </div>

      {deleteConfirmModal}

      {!readOnly || showResubmitNextOnly ? (
        <RenewSectionFooter
          onPrevious={() => {
            router.prefetch(wasteManagementTabHref);
            router.push(wasteManagementTabHref);
          }}
          onPrimary={
            showResubmitNextOnly
              ? () => {
                  router.prefetch(quickViewTabHref);
                  router.push(quickViewTabHref);
                }
              : () => void handleSave()
          }
          primaryLabel={showResubmitNextOnly ? 'Next Section' : 'Save'}
          primaryLoading={showResubmitNextOnly ? false : submitting}
        />
      ) : null}
    </div>
  );
}
