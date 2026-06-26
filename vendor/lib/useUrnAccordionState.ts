'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  persistUrnIntroMap,
  persistUrnIntroOpen,
  readUrnIntroMap,
  readUrnIntroOpen,
} from '@/lib/urnAccordionSessionState';

export function useUrnIntroAccordion(urnNo: string, introKey: string, defaultOpen = false) {
  const [isOpen, setIsOpenState] = useState(defaultOpen);

  const restoreIntro = useCallback(() => {
    if (!urnNo.trim()) return;
    const stored = readUrnIntroOpen(introKey, urnNo);
    if (stored !== null) setIsOpenState(stored);
  }, [introKey, urnNo]);

  useEffect(() => {
    restoreIntro();
  }, [restoreIntro]);

  const toggleIntro = useCallback(() => {
    setIsOpenState((prev) => {
      const next = !prev;
      if (urnNo.trim()) persistUrnIntroOpen(introKey, urnNo, next);
      return next;
    });
  }, [introKey, urnNo]);

  const setIsOpen = useCallback(
    (value: boolean) => {
      setIsOpenState(value);
      if (urnNo.trim()) persistUrnIntroOpen(introKey, urnNo, value);
    },
    [introKey, urnNo],
  );

  return { isOpen, toggleIntro, restoreIntro, setIsOpen };
}

export function useUrnIntroMapAccordion<T extends Record<string, boolean>>(
  urnNo: string,
  sectionKey: string,
  defaults: T,
) {
  const [openMap, setOpenMapState] = useState<T>(defaults);

  const restoreIntros = useCallback(() => {
    if (!urnNo.trim()) return;
    const stored = readUrnIntroMap(sectionKey, urnNo);
    if (!stored) return;
    setOpenMapState((prev) => ({ ...prev, ...stored }) as T);
  }, [sectionKey, urnNo]);

  useEffect(() => {
    restoreIntros();
  }, [restoreIntros]);

  const toggleIntro = useCallback(
    (key: keyof T & string) => {
      setOpenMapState((prev) => {
        const next = { ...prev, [key]: !prev[key] } as T;
        if (urnNo.trim()) persistUrnIntroMap(sectionKey, urnNo, next);
        return next;
      });
    },
    [sectionKey, urnNo],
  );

  const setIntroOpen = useCallback(
    (key: keyof T & string, value: boolean) => {
      setOpenMapState((prev) => {
        const next = { ...prev, [key]: value } as T;
        if (urnNo.trim()) persistUrnIntroMap(sectionKey, urnNo, next);
        return next;
      });
    },
    [sectionKey, urnNo],
  );

  return { openMap, toggleIntro, setIntroOpen, restoreIntros };
}
