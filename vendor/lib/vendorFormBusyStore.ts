/**
 * Global "form busy" depth for the vendor app: mutating `api()` requests (POST/PUT/PATCH/DELETE),
 * `runWithVendorFormBusy`, and async shared `Button` handlers increment depth. While depth > 0 the
 * shell is non-interactive (`VendorFormBusyProvider` + `MainLayout`).
 */

let depth = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function subscribeVendorFormBusy(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getVendorFormBusyDepth(): number {
  return depth;
}

export function incrementVendorFormBusy(): void {
  depth += 1;
  emit();
}

export function decrementVendorFormBusy(): void {
  depth = Math.max(0, depth - 1);
  emit();
}

export function isPromiseLike<T = unknown>(value: unknown): value is PromiseLike<T> {
  return value != null && typeof (value as PromiseLike<T>).then === 'function';
}

/** For non-axios actions (e.g. raw `fetch`): wrap so the main shell stays locked for the whole operation. */
export async function runWithVendorFormBusy<T>(fn: () => Promise<T>): Promise<T> {
  incrementVendorFormBusy();
  try {
    return await fn();
  } finally {
    decrementVendorFormBusy();
  }
}
