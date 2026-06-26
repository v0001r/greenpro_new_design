'use client';

import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { dedupeManufacturingUnits, type ManufacturingUnitLike } from '@/lib/processManufacturingAggregate';
import {
  applyEcdYear1ChangeToUnit,
  applyEcdYear2ChangeToUnit,
  applyEcdYear3ChangeToUnit,
  buildMpUnitSubmitPayload,
  calcTotalEnergy,
  collectMpUnitDeleteIds,
  coerceMpUnitDbId,
  joinMeasuresFromUnits,
  joinRainWaterFromUnits,
  makeManufacturingUnit,
  mapMpApiRowsToUnitRows,
  roundTo,
  type ManufacturingUnitRow,
} from '@/lib/manufacturingProcessUnitModel';
import type { ProcessManufacturingSubmitDto } from '@/services/processManufacturing.service';
import type { ProcessMpManufacturingUnitDto } from '@/services/processMpManufacturingUnits.service';
import { isMpWmSupportingDocAllowed } from '@/lib/mpWmSupportingDocumentUpload';

export type MpManufacturingSubmitBundle = {
  processManufacturing: ProcessManufacturingSubmitDto;
  unitPayloads: ProcessMpManufacturingUnitDto[];
  deleteUnitIds: number[];
};

export function useVendorManufacturingUnits(initialRows?: unknown[]) {
  const [manufacturingUnits, setManufacturingUnits] = useState<ManufacturingUnitRow[]>(() =>
    initialRows?.length ? mapMpApiRowsToUnitRows(initialRows) : [makeManufacturingUnit()]
  );
  const rawServerMpRowsRef = useRef<unknown[]>([]);

  const patchManufacturingUnit = useCallback((idx: number, patch: Partial<ManufacturingUnitRow>) => {
    setManufacturingUnits((prev) => {
      const next = [...prev];
      if (!next[idx]) return prev;
      next[idx] = { ...next[idx], ...patch };
      return next;
    });
  }, []);

  const handleEcdYear3Change = useCallback((idx: number, value: string) => {
    setManufacturingUnits((prev) => {
      const current = prev[idx];
      if (!current) return prev;
      const next = [...prev];
      next[idx] = applyEcdYear3ChangeToUnit(current, value);
      return next;
    });
  }, []);

  const handleEcdYear2Change = useCallback((idx: number, value: string) => {
    setManufacturingUnits((prev) => {
      const current = prev[idx];
      if (!current) return prev;
      const next = [...prev];
      next[idx] = applyEcdYear2ChangeToUnit(current, value);
      return next;
    });
  }, []);

  const handleEcdYear1Change = useCallback((idx: number, value: string) => {
    setManufacturingUnits((prev) => {
      const current = prev[idx];
      if (!current) return prev;
      const next = [...prev];
      next[idx] = applyEcdYear1ChangeToUnit(current, value);
      return next;
    });
  }, []);

  const handleManufacturingUnitNameChange = useCallback((unitIndex: number, _unitId: string, value: string) => {
    setManufacturingUnits((prev) => {
      const next = [...prev];
      if (!next[unitIndex]) return prev;
      next[unitIndex] = { ...next[unitIndex], unitName: value };
      return next;
    });
  }, []);

  const addManufacturingUnit = useCallback(() => {
    setManufacturingUnits((prev) => [...prev, makeManufacturingUnit()]);
  }, []);

  const removeManufacturingUnit = useCallback((unitId: string) => {
    setManufacturingUnits((prev) => {
      const filtered = prev.filter((x) => x.id !== unitId);
      return filtered.length > 0 ? filtered : [makeManufacturingUnit()];
    });
  }, []);

  const hydrateFromApiRows = useCallback((rawMpUnits: unknown[]) => {
    rawServerMpRowsRef.current = rawMpUnits;
    const deduped = dedupeManufacturingUnits(rawMpUnits as ManufacturingUnitLike[]);
    setManufacturingUnits(mapMpApiRowsToUnitRows(deduped));
  }, []);

  const setRawServerMpRows = useCallback((rows: unknown[]) => {
    rawServerMpRowsRef.current = rows;
  }, []);

  const dropRawServerMpUnitByDbId = useCallback((dbId: number) => {
    rawServerMpRowsRef.current = rawServerMpRowsRef.current.filter((row) => {
      const r = row as Record<string, unknown>;
      const id = coerceMpUnitDbId(
        r.processRenewMpManufacturingUnitId ?? r.process_renew_mp_manufacturing_unit_id
      );
      return id !== dbId;
    });
  }, []);

  const buildSubmitPayloads = useCallback(
    (
      urnNo: string,
      opts: {
        beyondTheFenceInitiatives: string;
        portableWaterDemand?: string;
        rainWaterHarvesting?: string;
        files?: File[];
      }
    ): MpManufacturingSubmitBundle => {
      const units = manufacturingUnits;
      const totalEnergyConsumptionCalculated = units.reduce((sum, unit) => sum + calcTotalEnergy(unit, 3), 0);

      const allowedFiles = (opts.files ?? []).filter(isMpWmSupportingDocAllowed).map((file) => ({
        file,
        fileName: file.name,
      }));

      const processManufacturing: ProcessManufacturingSubmitDto = {
        urnNo,
        portableWaterDemand:
          (opts.portableWaterDemand ?? '').trim() ||
          joinMeasuresFromUnits(units),
        rainWaterHarvesting:
          (opts.rainWaterHarvesting ?? '').trim() ||
          joinRainWaterFromUnits(units),
        beyondTheFenceInitiatives: opts.beyondTheFenceInitiatives,
        totalEnergyConsumption: roundTo(totalEnergyConsumptionCalculated, 2),
        processManufacturingStatus: 1,
        files: allowedFiles,
      };

      const unitPayloads = units.map((u) => buildMpUnitSubmitPayload(u, urnNo, { forRenew: true }));
      const deleteUnitIds = collectMpUnitDeleteIds(rawServerMpRowsRef.current, units);

      return { processManufacturing, unitPayloads, deleteUnitIds };
    },
    [manufacturingUnits]
  );

  return {
    manufacturingUnits,
    setManufacturingUnits: setManufacturingUnits as Dispatch<SetStateAction<ManufacturingUnitRow[]>>,
    patchManufacturingUnit,
    handleEcdYear1Change,
    handleEcdYear2Change,
    handleEcdYear3Change,
    handleManufacturingUnitNameChange,
    addManufacturingUnit,
    removeManufacturingUnit,
    hydrateFromApiRows,
    buildSubmitPayloads,
    setRawServerMpRows,
    dropRawServerMpUnitByDbId,
  };
}
