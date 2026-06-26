'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep11QuarryingImpactReductionForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Reduce Environmental Impact due to Quarrying" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
