import { createElement, useCallback, useState, type ReactNode } from 'react';

import toast from 'react-hot-toast';

import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';

import {

  deleteRenewScopedDocument,

  resolveRenewDocumentDeleteSectionKeys,

} from '@/lib/renew/renewDocumentDelete';

import type { DocumentSectionKey } from '@/services/document.service';

type PendingDelete = {
  doc: Record<string, unknown>;
  documentId: number;
  key: string;
};



function getDocumentId(doc: Record<string, unknown>): number | null {

  const id = Number(doc.productDocumentId ?? doc.product_document_id ?? doc.documentId);

  return Number.isFinite(id) && id > 0 ? id : null;

}



function readDeleteError(error: unknown): string {

  const err = error as {

    response?: { data?: { message?: string | string[] } };

    message?: string;

  };

  const apiMessage = err.response?.data?.message;

  if (Array.isArray(apiMessage)) return apiMessage.join(', ');

  if (typeof apiMessage === 'string' && apiMessage.trim()) return apiMessage;

  if (err.message?.trim()) return err.message;

  return 'Failed to delete document';

}



export function useRenewDocumentSoftDelete(opts: {

  urnNo: string;

  renewalCycleId?: string | null;

  sectionKey: DocumentSectionKey;

  /**

   * Manufacturing / waste / innovation renew docs are removed via section POST

   * (`existingDocumentIds` keep-list). DELETE /documents is not wired for those yet.

   */

  preferSectionPostDelete?: boolean;

  instantDeleteDocument?: (documentId: number, doc: Record<string, unknown>) => Promise<void>;

  verifyDocumentDeleted?: (documentId: number) => Promise<boolean>;

  onDocumentRemoved?: (documentId: number) => void;

  onDeleted?: () => void | Promise<void>;

}) {

  const [deletingKeys, setDeletingKeys] = useState<string[]>([]);

  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);



  const isDeleting = useCallback(

    (doc: Record<string, unknown>) => {

      const id = getDocumentId(doc);

      if (id == null) return false;

      return deletingKeys.includes(`${opts.sectionKey}-${id}`);

    },

    [deletingKeys, opts.sectionKey]

  );



  const deleteExistingDocument = useCallback(

    (doc: Record<string, unknown>) => {

      const documentId = getDocumentId(doc);

      if (documentId == null) {

        toast.error('Missing document id');

        return;

      }



      const key = `${opts.sectionKey}-${documentId}`;

      if (deletingKeys.includes(key)) return;



      setPendingDelete({
        doc,
        documentId,
        key,
      });

    },

    [opts.sectionKey, deletingKeys]

  );



  const cancelPendingDelete = useCallback(() => {

    if (pendingDelete && deletingKeys.includes(pendingDelete.key)) return;

    setPendingDelete(null);

  }, [pendingDelete, deletingKeys]);



  const confirmPendingDelete = useCallback(async () => {

    if (!pendingDelete) return;



    const { documentId, key, doc } = pendingDelete;

    try {

      setDeletingKeys((prev) => [...prev, key]);



      const cycle = opts.renewalCycleId?.trim();

      const sectionKeys = resolveRenewDocumentDeleteSectionKeys(opts.sectionKey, doc);

      let deleteError: unknown = null;



      const runSectionPostDelete = async () => {

        if (!opts.instantDeleteDocument) {

          throw new Error('Document delete is not available for this section.');

        }

        await opts.instantDeleteDocument(documentId, doc);

      };



      if (opts.preferSectionPostDelete) {

        await runSectionPostDelete();

      } else if (cycle) {

        try {

          await deleteRenewScopedDocument({

            documentId,

            urnNo: opts.urnNo,

            renewalCycleId: cycle,

            sectionKeys,

          });

        } catch (error) {

          deleteError = error;

          if (!opts.instantDeleteDocument) throw error;

          await runSectionPostDelete();

        }

      } else if (opts.instantDeleteDocument) {

        await runSectionPostDelete();

      } else {

        throw new Error('Renewal cycle is not loaded. Refresh the page and try again.');

      }



      await opts.onDeleted?.();



      const stillPresent = (await opts.verifyDocumentDeleted?.(documentId)) ?? false;

      if (stillPresent) {

        const fallbackHint = deleteError

          ? ` Server delete was rejected (${readDeleteError(deleteError)}).`

          : '';

        throw new Error(

          `The document was not removed from the server.${fallbackHint} Backend must honor renew document delete for this section.`

        );

      }



      opts.onDocumentRemoved?.(documentId);

      toast.success('Document deleted.');

      setPendingDelete(null);

    } catch (error: unknown) {

      toast.error(readDeleteError(error));

    } finally {

      setDeletingKeys((prev) => prev.filter((k) => k !== key));

    }

  }, [

    pendingDelete,

    opts.urnNo,

    opts.renewalCycleId,

    opts.sectionKey,

    opts.preferSectionPostDelete,

    opts.instantDeleteDocument,

    opts.verifyDocumentDeleted,

    opts.onDocumentRemoved,

    opts.onDeleted,

  ]);



  const deleteConfirmModal: ReactNode = createElement(ConfirmActionModal, {

    open: pendingDelete !== null,

    title: 'Delete document?',

    description: pendingDelete ? 'Are you sure you want to delete this document?' : null,

    confirmLabel: 'Delete',

    confirmVariant: 'danger',

    overlayClassName: 'z-[250]',

    isLoading: pendingDelete ? deletingKeys.includes(pendingDelete.key) : false,

    loadingConfirmLabel: 'Deleting...',

    closeOnBackdropClick: !pendingDelete || !deletingKeys.includes(pendingDelete.key),

    onCancel: cancelPendingDelete,

    onConfirm: () => void confirmPendingDelete(),

  });



  return { deleteExistingDocument, isDeleting, deleteConfirmModal };

}


