import { runWithVendorFormBusy } from '@/lib/vendorFormBusyStore';

/** Locks vendor shell + tab UI until save finishes (toast shown inside `action`). */
export async function runUrnTabSave(
  setSaving: (value: boolean) => void,
  action: () => Promise<void>,
  options?: { lockRef?: { current: boolean } }
): Promise<void> {
  if (options?.lockRef?.current) return;

  await runWithVendorFormBusy(async () => {
    if (options?.lockRef) options.lockRef.current = true;
    setSaving(true);
    try {
      await action();
    } finally {
      if (options?.lockRef) options.lockRef.current = false;
      setSaving(false);
    }
  });
}
