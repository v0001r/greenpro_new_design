'use client';

import { useEffect, useMemo, useState } from 'react';
import { RAW_MATERIALS_STEP_META, parseCategoryRawMaterialForms } from '../constants/rawMaterialsStepMeta';
import RawMaterialsStepRenderer from './RawMaterialsStepRenderer';
import type { RawMaterialsContainerProps, RawMaterialsStepId } from '../types/rawMaterials.types';

export default function RawMaterialsContainer({
  initialStep = 1,
  categoryRawMaterialForms,
  urnStatus,
  canEditStep,
  onSaveDraft,
  onSaveNext,
  initialData,
  readOnly = false,
  onChange,
}: RawMaterialsContainerProps) {
  const configuredStepIds = useMemo(() => {
    const parsed = parseCategoryRawMaterialForms(categoryRawMaterialForms);
    if (parsed.length > 0) {
      return parsed;
    }
    if (categoryRawMaterialForms !== undefined && categoryRawMaterialForms !== null) {
      return [];
    }
    return RAW_MATERIALS_STEP_META.map((step) => step.id);
  }, [categoryRawMaterialForms]);

  const [stepLocalState, setStepLocalState] = useState<Partial<Record<RawMaterialsStepId, unknown>>>({});
  const [currentStep, setCurrentStep] = useState<RawMaterialsStepId>(
    (configuredStepIds.includes(initialStep) ? initialStep : configuredStepIds[0]) ?? 1
  );

  useEffect(() => {
    if (configuredStepIds.length === 0) return;
    if (!configuredStepIds.includes(currentStep)) {
      setCurrentStep(configuredStepIds[0]);
    }
  }, [configuredStepIds, currentStep]);

  const currentMeta = useMemo(
    () => RAW_MATERIALS_STEP_META.find((step) => step.id === currentStep),
    [currentStep]
  );
  const activeIndex = configuredStepIds.indexOf(currentStep);
  const isEditable = !readOnly && (canEditStep ? canEditStep(currentStep, urnStatus) : true);

  const handleStepChange = (data: unknown) => {
    setStepLocalState((prev) => {
      const nextState = { ...prev, [currentStep]: data };
      onChange?.(nextState);
      return nextState;
    });
  };

  const handleSaveDraft = () => {
    onSaveDraft?.(currentStep, stepLocalState[currentStep]);
  };

  const handleSaveNext = () => {
    onSaveNext?.(currentStep, stepLocalState[currentStep]);
    const nextStep = configuredStepIds[activeIndex + 1];
    if (nextStep) {
      setCurrentStep(nextStep);
    }
  };

  if (configuredStepIds.length === 0) {
    return (
      <section className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700">
        No raw material sections configured for this category.
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <header className="rounded-lg border border-gray-200 bg-white p-4">
        <p className="text-sm font-semibold text-gray-600">Raw Materials Multi-Step Form</p>
        <p className="text-base font-bold text-gray-900">
          {currentMeta?.code} - {currentMeta?.title}
        </p>
      </header>

      <nav className="flex flex-wrap gap-2">
        {configuredStepIds.map((stepId) => {
          const step = RAW_MATERIALS_STEP_META.find((item) => item.id === stepId);
          if (!step) return null;
          return (
          <button
            key={step.id}
            type="button"
            onClick={() => setCurrentStep(step.id)}
            className={`rounded border px-3 py-2 text-xs font-semibold ${
              step.id === currentStep
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-gray-300 bg-white text-gray-700'
            }`}
          >
            {step.id}
          </button>
          );
        })}
      </nav>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <RawMaterialsStepRenderer
          stepId={currentStep}
          initialData={stepLocalState[currentStep] ?? initialData}
          readOnly={!isEditable}
          onChange={handleStepChange}
        />
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleSaveDraft}
          disabled={!isEditable}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save Draft
        </button>
        <button
          type="button"
          onClick={handleSaveNext}
          disabled={!isEditable}
          className="rounded bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save & Next
        </button>
      </div>
    </section>
  );
}
