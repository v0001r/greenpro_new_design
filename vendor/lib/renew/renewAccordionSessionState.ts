import type { Dispatch, SetStateAction } from 'react';

export type RenewAccordionScope = {
  sectionKey: string;
  urnNo: string;
  renewalCycleId?: string | null;
};

function scopeStorageSuffix(urnNo: string, renewalCycleId?: string | null): string {
  const urn = String(urnNo ?? '').trim();
  const cycle = String(renewalCycleId ?? '').trim();
  return cycle ? `${urn}:${cycle}` : urn;
}

function introOpenKey(sectionKey: string, urnNo: string, renewalCycleId?: string | null): string {
  return `renew-${sectionKey}-intro-open:${scopeStorageSuffix(urnNo, renewalCycleId)}`;
}

function introMapKey(sectionKey: string, urnNo: string, renewalCycleId?: string | null): string {
  return `renew-${sectionKey}-intro-map:${scopeStorageSuffix(urnNo, renewalCycleId)}`;
}

function unitsOpenKey(sectionKey: string, urnNo: string, renewalCycleId?: string | null): string {
  return `renew-${sectionKey}-units-open:${scopeStorageSuffix(urnNo, renewalCycleId)}`;
}

/** @deprecated Legacy urn-only keys — read fallback only */
function legacyIntroOpenKey(sectionKey: string, urnNo: string): string {
  return `renew-${sectionKey}-intro-open:${urnNo}`;
}

function legacyUnitsOpenKey(sectionKey: string, urnNo: string): string {
  return `renew-${sectionKey}-units-open:${urnNo}`;
}

function legacyManufacturingIntroKey(urnNo: string): string {
  return `renew-mp-intros:${urnNo}`;
}

function readSessionItem(primaryKey: string, legacyKeys: string[] = []): string | null {
  if (typeof window === 'undefined') return null;
  const primary = sessionStorage.getItem(primaryKey);
  if (primary !== null) return primary;
  for (const key of legacyKeys) {
    const value = sessionStorage.getItem(key);
    if (value !== null) return value;
  }
  return null;
}

export function readRenewIntroOpen(
  sectionKey: string,
  urnNo: string,
  renewalCycleId?: string | null
): boolean | null {
  if (!urnNo) return null;
  const raw = readSessionItem(introOpenKey(sectionKey, urnNo, renewalCycleId), [
    legacyIntroOpenKey(sectionKey, urnNo),
  ]);
  if (raw === '1') return true;
  if (raw === '0') return false;
  return null;
}

export function persistRenewIntroOpen(
  sectionKey: string,
  urnNo: string,
  open: boolean,
  renewalCycleId?: string | null
): void {
  if (typeof window === 'undefined' || !urnNo) return;
  sessionStorage.setItem(introOpenKey(sectionKey, urnNo, renewalCycleId), open ? '1' : '0');
}

export function readRenewIntroMap(
  sectionKey: string,
  urnNo: string,
  renewalCycleId?: string | null
): Record<string, boolean> | null {
  if (!urnNo) return null;
  try {
    const raw = readSessionItem(introMapKey(sectionKey, urnNo, renewalCycleId), [
      legacyManufacturingIntroKey(urnNo),
    ]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function persistRenewIntroMap(
  sectionKey: string,
  urnNo: string,
  openMap: Record<string, boolean>,
  renewalCycleId?: string | null
): void {
  if (typeof window === 'undefined' || !urnNo) return;
  sessionStorage.setItem(
    introMapKey(sectionKey, urnNo, renewalCycleId),
    JSON.stringify(openMap)
  );
}

export type RenewUnitAccordionTarget = {
  id: string;
  isOpen: boolean;
  processMpManufacturingUnitId?: number;
  processRenewMpManufacturingUnitId?: number;
  processWmManufacturingUnitId?: number;
  processRenewWmManufacturingUnitId?: number;
};

export function renewUnitAccordionStorageKey(unit: RenewUnitAccordionTarget, index: number): string {
  const mpDbId = Number(
    unit.processRenewMpManufacturingUnitId ?? unit.processMpManufacturingUnitId ?? 0
  );
  if (Number.isFinite(mpDbId) && mpDbId > 0) return `mp-db:${mpDbId}`;

  const wmDbId = Number(
    unit.processRenewWmManufacturingUnitId ?? unit.processWmManufacturingUnitId ?? 0
  );
  if (Number.isFinite(wmDbId) && wmDbId > 0) return `wm-db:${wmDbId}`;

  const clientId = String(unit.id ?? '').trim();
  if (clientId) return `local:${clientId}`;
  return `idx:${index}`;
}

function resolveStoredUnitOpen(
  stored: Record<string, boolean>,
  unit: RenewUnitAccordionTarget,
  index: number
): boolean | undefined {
  const key = renewUnitAccordionStorageKey(unit, index);
  if (Object.prototype.hasOwnProperty.call(stored, key)) return stored[key];

  if (Object.prototype.hasOwnProperty.call(stored, unit.id)) return stored[unit.id];

  const mpDbId = Number(
    unit.processRenewMpManufacturingUnitId ?? unit.processMpManufacturingUnitId ?? 0
  );
  if (Number.isFinite(mpDbId) && mpDbId > 0) {
    const legacy = Object.entries(stored).find(([storedKey]) => storedKey.endsWith(`-${mpDbId}`));
    if (legacy) return legacy[1];
  }

  const wmDbId = Number(
    unit.processRenewWmManufacturingUnitId ?? unit.processWmManufacturingUnitId ?? 0
  );
  if (Number.isFinite(wmDbId) && wmDbId > 0) {
    const legacy = Object.entries(stored).find(
      ([storedKey]) => storedKey === `wm-unit-db-${wmDbId}` || storedKey.endsWith(`-${wmDbId}`)
    );
    if (legacy) return legacy[1];
  }

  return undefined;
}

export function readRenewUnitsOpenMap(
  sectionKey: string,
  urnNo: string,
  renewalCycleId?: string | null
): Record<string, boolean> | null {
  if (!urnNo) return null;
  try {
    const raw = readSessionItem(unitsOpenKey(sectionKey, urnNo, renewalCycleId), [
      legacyUnitsOpenKey(sectionKey, urnNo),
    ]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function applyRenewUnitsOpenMap<T extends RenewUnitAccordionTarget>(
  urnNo: string,
  sectionKey: string,
  units: T[],
  renewalCycleId?: string | null
): T[] {
  const stored = readRenewUnitsOpenMap(sectionKey, urnNo, renewalCycleId);
  if (!stored) return units;
  return units.map((unit, index) => {
    const storedOpen = resolveStoredUnitOpen(stored, unit, index);
    if (storedOpen === undefined) return unit;
    return { ...unit, isOpen: storedOpen };
  });
}

/** Apply stored accordion open state immediately after mapping API unit rows. */
export function mergeRenewUnitsHydrationWithStoredOpenState<
  T extends { id: string; isOpen: boolean },
>(
  urnNo: string,
  sectionKey: string,
  units: T[],
  renewalCycleId?: string | null
): T[] {
  return applyRenewUnitsOpenMap(urnNo, sectionKey, units, renewalCycleId);
}

export function persistRenewUnitsOpenMap(
  sectionKey: string,
  urnNo: string,
  units: RenewUnitAccordionTarget[],
  renewalCycleId?: string | null
): void {
  if (typeof window === 'undefined' || !urnNo) return;
  const openMap = Object.fromEntries(
    units.map((unit, index) => [renewUnitAccordionStorageKey(unit, index), unit.isOpen])
  );
  sessionStorage.setItem(
    unitsOpenKey(sectionKey, urnNo, renewalCycleId),
    JSON.stringify(openMap)
  );
}

export function persistRenewUnitCardsOpenMap(
  sectionKey: string,
  urnNo: string,
  expandedCards: Record<string, boolean>,
  renewalCycleId?: string | null
): void {
  if (typeof window === 'undefined' || !urnNo) return;
  sessionStorage.setItem(
    unitsOpenKey(sectionKey, urnNo, renewalCycleId),
    JSON.stringify(expandedCards)
  );
}

export function wrapRenewUnitsSetter<T extends RenewUnitAccordionTarget>(
  setUnits: Dispatch<SetStateAction<T[]>>,
  scope: RenewAccordionScope,
  skipPersistRef?: { current: boolean }
): Dispatch<SetStateAction<T[]>> {
  return (action) => {
    setUnits((prev) => {
      const next = typeof action === 'function' ? action(prev) : action;
      if (!skipPersistRef?.current) {
        persistRenewUnitsOpenMap(scope.sectionKey, scope.urnNo, next, scope.renewalCycleId);
      }
      return next;
    });
  };
}
