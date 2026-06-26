'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep07SolarRecoveryForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Recovery of Broken Solar Cells / Modules" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
