/** Persist raw-materials wizard step indices the vendor has opened (survives page refresh). */

const storageKey = (urnNo: string) => `raw-materials-visited-steps:${urnNo.trim()}`;

export function readRawMaterialsVisitedStepIndices(urnNo: string): Set<number> | null {
  if (typeof window === 'undefined' || !urnNo.trim()) return null;
  try {
    const raw = sessionStorage.getItem(storageKey(urnNo));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const indices = parsed
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value >= 0);
    return indices.length ? new Set(indices) : null;
  } catch {
    return null;
  }
}

export function persistRawMaterialsVisitedStepIndices(
  urnNo: string,
  indices: ReadonlySet<number>
): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  sessionStorage.setItem(storageKey(urnNo), JSON.stringify([...indices].sort((a, b) => a - b)));
}

export function clearRawMaterialsVisitedStepIndices(urnNo: string): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  sessionStorage.removeItem(storageKey(urnNo));
}
