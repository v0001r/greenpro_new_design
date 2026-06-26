'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  persistRenewIntroMap,
  persistRenewIntroOpen,
  readRenewIntroMap,
  readRenewIntroOpen,
  type RenewAccordionScope,
} from '@/lib/renew/renewAccordionSessionState';

export type { RenewAccordionScope };

function readIntroOpenFromSession(
  scope: RenewAccordionScope,
  defaultOpen: boolean
): boolean {
  if (typeof window === 'undefined') return defaultOpen;
  return readRenewIntroOpen(scope.sectionKey, scope.urnNo, scope.renewalCycleId) ?? defaultOpen;
}

function readIntroMapFromSession<T extends Record<string, boolean>>(
  scope: RenewAccordionScope,
  defaults: T
): T {
  if (typeof window === 'undefined') return defaults;
  const stored = readRenewIntroMap(scope.sectionKey, scope.urnNo, scope.renewalCycleId);
  return stored ? ({ ...defaults, ...stored } as T) : defaults;
}

export function useRenewIntroAccordion(
  scope: RenewAccordionScope,
  defaultOpen = false
) {
  const [isOpen, setIsOpenState] = useState(() => readIntroOpenFromSession(scope, defaultOpen));

  useEffect(() => {
    setIsOpenState(readIntroOpenFromSession(scope, defaultOpen));
  }, [scope.sectionKey, scope.urnNo, scope.renewalCycleId, defaultOpen]);

  const restoreIntro = useCallback(() => {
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

  const setIsOpen = useCallback(
    (value: boolean) => {
      setIsOpenState(value);
      persistRenewIntroOpen(scope.sectionKey, scope.urnNo, value, scope.renewalCycleId);
    },
    [scope.sectionKey, scope.urnNo, scope.renewalCycleId]
  );

  return { isOpen, toggleIntro, restoreIntro, setIsOpen };
}

export function useRenewIntroMapAccordion<T extends Record<string, boolean>>(
  scope: RenewAccordionScope,
  defaults: T
) {
  const [openMap, setOpenMapState] = useState<T>(() => readIntroMapFromSession(scope, defaults));

  useEffect(() => {
    setOpenMapState(readIntroMapFromSession(scope, defaults));
  }, [scope.sectionKey, scope.urnNo, scope.renewalCycleId, defaults]);

  const restoreIntros = useCallback(() => {
    const stored = readRenewIntroMap(scope.sectionKey, scope.urnNo, scope.renewalCycleId);
    if (!stored) return;
    setOpenMapState((prev) => ({ ...prev, ...stored }) as T);
  }, [scope.sectionKey, scope.urnNo, scope.renewalCycleId]);

  const toggleIntro = useCallback(
    (key: keyof T & string) => {
      setOpenMapState((prev) => {
        const next = { ...prev, [key]: !prev[key] } as T;
        persistRenewIntroMap(scope.sectionKey, scope.urnNo, next, scope.renewalCycleId);
        return next;
      });
    },
    [scope.sectionKey, scope.urnNo, scope.renewalCycleId]
  );

  return { openMap, toggleIntro, restoreIntros };
}
