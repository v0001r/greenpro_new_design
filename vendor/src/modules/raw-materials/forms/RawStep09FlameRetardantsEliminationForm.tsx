'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep09FlameRetardantsEliminationForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Elimination of Prohibited Flame Retardants" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
