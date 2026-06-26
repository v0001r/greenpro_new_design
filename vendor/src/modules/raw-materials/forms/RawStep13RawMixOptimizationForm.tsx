'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep13RawMixOptimizationForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Optimization of Raw Mix" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
