'use client';

import { useCallback, useEffect, useState } from 'react';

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
  return `admin-renew-${sectionKey}-intro-open:${scopeStorageSuffix(urnNo, renewalCycleId)}`;
}

function unitsOpenKey(sectionKey: string, urnNo: string, renewalCycleId?: string | null): string {
  return `admin-renew-${sectionKey}-units-open:${scopeStorageSuffix(urnNo, renewalCycleId)}`;
}

export function readRenewIntroOpen(
  sectionKey: string,
  urnNo: string,
  renewalCycleId?: string | null
): boolean | null {
  if (typeof window === 'undefined' || !urnNo) return null;
  const raw = sessionStorage.getItem(introOpenKey(sectionKey, urnNo, renewalCycleId));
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

export function readRenewUnitCardsOpenMap(
  sectionKey: string,
  urnNo: string,
  renewalCycleId?: string | null
): Record<string, boolean> | null {
  if (typeof window === 'undefined' || !urnNo) return null;
  try {
    const raw = sessionStorage.getItem(unitsOpenKey(sectionKey, urnNo, renewalCycleId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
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

export function useRenewIntroAccordion(
  scope: RenewAccordionScope,
  defaultOpen = false
) {
  const [isOpen, setIsOpenState] = useState(defaultOpen);

  useEffect(() => {
    const stored = readRenewIntroOpen(scope.sectionKey, scope.urnNo, scope.renewalCycleId);
    if (stored !== null) setIsOpenState(stored);
  }, [scope.sectionKey, scope.urnNo, scope.renewalCycleId]);

  const toggleIntro = useCallback(() => {
    setIsOpenState((prev) => {
      const next = !prev;
      persistRenewIntroOpen(scope.sectionKey, scope.urnNo, next, scope.renewalCycleId);
      return next;
    });
  }, [scope.sectionKey, scope.urnNo, scope.renewalCycleId]);

  return { isOpen, toggleIntro };
}

export function useRenewUnitCardsAccordion(
  scope: RenewAccordionScope,
  cardKeys: string[]
) {
  const [expandedCards, setExpandedCardsState] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!scope.urnNo || cardKeys.length === 0) return;
    const stored = readRenewUnitCardsOpenMap(scope.sectionKey, scope.urnNo, scope.renewalCycleId);
    if (!stored) return;
    setExpandedCardsState((prev) => {
      const next = { ...prev };
      for (const key of cardKeys) {
        if (key in stored) next[key] = stored[key];
      }
      return next;
    });
  }, [scope.sectionKey, scope.urnNo, scope.renewalCycleId, cardKeys.join('|')]);

  const isCardExpanded = useCallback(
    (key: string) => expandedCards[key] === true,
    [expandedCards]
  );

  const toggleCard = useCallback(
    (key: string) => {
      setExpandedCardsState((prev) => {
        const next = { ...prev, [key]: prev[key] !== true };
        persistRenewUnitCardsOpenMap(scope.sectionKey, scope.urnNo, next, scope.renewalCycleId);
        return next;
      });
    },
    [scope.sectionKey, scope.urnNo, scope.renewalCycleId]
  );

  return { isCardExpanded, toggleCard };
}
