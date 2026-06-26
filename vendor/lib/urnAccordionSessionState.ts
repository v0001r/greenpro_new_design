/** Persist intro + manufacturing-unit accordion state for vendor uncertified URN process tabs. */

export function urnUnitsOpenStorageKey(sectionKey: string, urnNo: string): string {
  return `urn-${sectionKey}-units-open:${urnNo}`;
}

export function urnIntroOpenStorageKey(introKey: string, urnNo: string): string {
  return `urn-${introKey}-intro-open:${urnNo}`;
}

export function urnIntroMapStorageKey(sectionKey: string, urnNo: string): string {
  return `urn-${sectionKey}-intro-map:${urnNo}`;
}

function readSessionItem(primaryKey: string): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(primaryKey);
}

export function readUrnIntroOpen(introKey: string, urnNo: string): boolean | null {
  if (!urnNo.trim()) return null;
  const raw = readSessionItem(urnIntroOpenStorageKey(introKey, urnNo.trim()));
  if (raw === '1') return true;
  if (raw === '0') return false;
  return null;
}

export function persistUrnIntroOpen(introKey: string, urnNo: string, open: boolean): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  sessionStorage.setItem(urnIntroOpenStorageKey(introKey, urnNo.trim()), open ? '1' : '0');
}

export function readUrnIntroMap(sectionKey: string, urnNo: string): Record<string, boolean> | null {
  if (!urnNo.trim()) return null;
  try {
    const raw = readSessionItem(urnIntroMapStorageKey(sectionKey, urnNo.trim()));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function persistUrnIntroMap(
  sectionKey: string,
  urnNo: string,
  openMap: Record<string, boolean>,
): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  sessionStorage.setItem(urnIntroMapStorageKey(sectionKey, urnNo.trim()), JSON.stringify(openMap));
}

export function readUrnUnitsOpenMap(
  sectionKey: string,
  urnNo: string
): Record<string, boolean> | null {
  if (typeof window === 'undefined' || !urnNo.trim()) return null;
  try {
    const raw = sessionStorage.getItem(urnUnitsOpenStorageKey(sectionKey, urnNo.trim()));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function applyUrnUnitsOpenMap<T extends { id: string; isOpen: boolean }>(
  urnNo: string,
  sectionKey: string,
  units: T[]
): T[] {
  const stored = readUrnUnitsOpenMap(sectionKey, urnNo);
  if (!stored) return units;
  return units.map((unit) => ({
    ...unit,
    isOpen: stored[unit.id] ?? unit.isOpen,
  }));
}

export function persistUrnUnitsOpenMap(
  sectionKey: string,
  urnNo: string,
  units: Array<{ id: string; isOpen: boolean }>
): void {
  if (typeof window === 'undefined' || !urnNo.trim()) return;
  const openMap = Object.fromEntries(units.map((unit) => [unit.id, unit.isOpen]));
  sessionStorage.setItem(
    urnUnitsOpenStorageKey(sectionKey, urnNo.trim()),
    JSON.stringify(openMap)
  );
}
