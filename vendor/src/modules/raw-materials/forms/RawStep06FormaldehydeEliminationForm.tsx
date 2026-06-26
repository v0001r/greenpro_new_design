'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep06FormaldehydeEliminationForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Elimination of Formaldehyde" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
