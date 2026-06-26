'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep15RmcAlternativeMaterialsForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Utilization of Alternative Raw Materials (RMC)" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
