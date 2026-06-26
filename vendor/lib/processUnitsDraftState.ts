/** Local manufacturing-process unit list edits before Save & continue (survives refresh). */

export type MpUnitsDraftPayload = {
  serverHydrationKey: string;
  units: unknown[];
};

const storageKey = (urnNo: string) => `urn-mp-units-draft:${urnNo.trim()}`;

export function readMpUnitsDraft(urnNo: string): MpUnitsDraftPayload | null {
  if (typeof window === 'undefined' || !urnNo.trim()) return null;
  try {
    const raw = sessionStorage.getItem(storageKey(urnNo));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MpUnitsDraftPayload;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.units)) return null;
    if (typeof parsed.serverHydrationKey !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistMpUnitsDraft(urnNo: string, payload: MpUnitsDraftPayload): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  sessionStorage.setItem(storageKey(urnNo), JSON.stringify(payload));
}

export function clearMpUnitsDraft(urnNo: string): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  sessionStorage.removeItem(storageKey(urnNo));
}
