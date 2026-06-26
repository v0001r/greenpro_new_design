'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep05GreenSupplyChainForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Green Supply Chain Management" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
