'use client';

import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { dedupeManufacturingUnits, type ManufacturingUnitLike } from '@/lib/processManufacturingAggregate';
import {
  applyHazardousWasteYear1ChangeToUnit,
  applyHazardousWasteYear2ChangeToUnit,
  applyHazardousWasteYear3ChangeToUnit,
  buildWmUnitSubmitPayload,
  collectWmUnitDeleteIds,
  joinWmImplementationFromUnits,
  makeWasteManagementUnit,
  mapWmApiRowsToUnitRows,
  type WasteManagementUnitRow,
} from '@/lib/wasteManagementProcessUnitModel';
import type { ProcessWmManufacturingUnitDto } from '@/services/processWmManufacturingUnits.service';

export type WmWasteSubmitBundle = {
  wmImplementationDetails: string;
  unitPayloads: ProcessWmManufacturingUnitDto[];
  deleteUnitIds: number[];
};

export function useVendorWasteManagementUnits(initialRows?: unknown[]) {
  const [wasteManagementUnits, setWasteManagementUnits] = useState<WasteManagementUnitRow[]>(() =>
    initialRows?.length ? mapWmApiRowsToUnitRows(initialRows) : [makeWasteManagementUnit()]
  );
  const rawServerWmRowsRef = useRef<unknown[]>([]);

  const patchWasteManagementUnit = useCallback((idx: number, patch: Partial<WasteManagementUnitRow>) => {
    setWasteManagementUnits((prev) => {
      const next = [...prev];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], ...patch };
      return next;
    });
  }, []);

  const handleHazardousWasteYear3Change = useCallback((idx: number, value: string) => {
    setWasteManagementUnits((prev) => {
      const current = prev[idx];
      if (!current) return prev;
      const next = [...prev];
      next[idx] = applyHazardousWasteYear3ChangeToUnit(current, value);
      return next;
    });
  }, []);

  const handleHazardousWasteYear2Change = useCallback((idx: number, value: string) => {
    setWasteManagementUnits((prev) => {
      const current = prev[idx];
      if (!current) return prev;
      const next = [...prev];
      next[idx] = applyHazardousWasteYear2ChangeToUnit(current, value);
      return next;
    });
  }, []);

  const handleHazardousWasteYear1Change = useCallback((idx: number, value: string) => {
    setWasteManagementUnits((prev) => {
      const current = prev[idx];
      if (!current) return prev;
      const next = [...prev];
      next[idx] = applyHazardousWasteYear1ChangeToUnit(current, value);
      return next;
    });
  }, []);

  const handleWasteManagementUnitNameChange = useCallback((unitIndex: number, _unitId: string, value: string) => {
    setWasteManagementUnits((prev) => {
      const next = [...prev];
      if (!next[unitIndex]) return prev;
      next[unitIndex] = { ...next[unitIndex], unitName: value };
      return next;
    });
  }, []);

  const addWasteManagementUnit = useCallback(() => {
    setWasteManagementUnits((prev) => [...prev, makeWasteManagementUnit()]);
  }, []);

  const removeWasteManagementUnit = useCallback((unitId: string) => {
    setWasteManagementUnits((prev) => {
      const filtered = prev.filter((x) => x.id !== unitId);
      return filtered.length > 0 ? filtered : [makeWasteManagementUnit()];
    });
  }, []);

  const hydrateFromApiRows = useCallback((rawWmUnits: unknown[]) => {
    rawServerWmRowsRef.current = rawWmUnits;
    const deduped = dedupeManufacturingUnits(rawWmUnits as ManufacturingUnitLike[]);
    setWasteManagementUnits(mapWmApiRowsToUnitRows(deduped));
  }, []);

  const setRawServerWmRows = useCallback((rows: unknown[]) => {
    rawServerWmRowsRef.current = rows;
  }, []);

  const buildSubmitPayloads = useCallback(
    (urnNo: string, opts?: { extraProcessDetails?: string }): WmWasteSubmitBundle => {
      const units = wasteManagementUnits;
      const joined = joinWmImplementationFromUnits(units);
      const wmImplementationDetails = joined || (opts?.extraProcessDetails ?? '').trim();

      const unitPayloads = units
        .filter((u) => u.unitName.trim() !== '')
        .map((u) => buildWmUnitSubmitPayload(u, urnNo));

      const deleteUnitIds = collectWmUnitDeleteIds(rawServerWmRowsRef.current, units);

      return { wmImplementationDetails, unitPayloads, deleteUnitIds };
    },
    [wasteManagementUnits]
  );

  return {
    wasteManagementUnits,
    setWasteManagementUnits: setWasteManagementUnits as Dispatch<SetStateAction<WasteManagementUnitRow[]>>,
    patchWasteManagementUnit,
    handleHazardousWasteYear1Change,
    handleHazardousWasteYear2Change,
    handleHazardousWasteYear3Change,
    handleWasteManagementUnitNameChange,
    addWasteManagementUnit,
    removeWasteManagementUnit,
    hydrateFromApiRows,
    buildSubmitPayloads,
    setRawServerWmRows,
  };
}
