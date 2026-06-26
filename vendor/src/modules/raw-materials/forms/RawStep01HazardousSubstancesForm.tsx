'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep01HazardousSubstancesForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Elimination of Hazardous Substances" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
