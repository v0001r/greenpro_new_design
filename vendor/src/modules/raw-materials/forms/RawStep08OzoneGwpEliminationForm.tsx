'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep08OzoneGwpEliminationForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Elimination of Ozone Depleting and Global Warming Substances" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
