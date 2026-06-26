'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep10ProhibitedSolventsEliminationForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Elimination of Prohibited Solvents" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
