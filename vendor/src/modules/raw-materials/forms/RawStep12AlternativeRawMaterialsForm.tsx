'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep12AlternativeRawMaterialsForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Utilization of Alternative Raw Materials" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
