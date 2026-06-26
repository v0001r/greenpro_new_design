'use client';

import { createContext, useContext } from 'react';

export type VendorTabResubmitContextValue = {
  /** When true, document dropzones on the active section are disabled. */
  uploadsDisabled: boolean;
  /** Optional allow-list of document stream keys; null = all uploads allowed in editable section. */
  allowedDocumentSlotKeys: Set<string> | null;
};

const defaultValue: VendorTabResubmitContextValue = {
  uploadsDisabled: false,
  allowedDocumentSlotKeys: null,
};

export const VendorTabResubmitContext = createContext<VendorTabResubmitContextValue>(defaultValue);

export function useVendorTabResubmitContext(): VendorTabResubmitContextValue {
  return useContext(VendorTabResubmitContext);
}

export function canUploadDocumentSlot(
  ctx: VendorTabResubmitContextValue,
  streamSlotKey: string | null | undefined
): boolean {
  if (ctx.uploadsDisabled) return false;
  if (!ctx.allowedDocumentSlotKeys || ctx.allowedDocumentSlotKeys.size === 0) return true;
  if (!streamSlotKey) return false;
  return ctx.allowedDocumentSlotKeys.has(streamSlotKey);
}
