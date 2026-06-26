'use client';

import RawStepScaffold from './RawStepScaffold';
import type { RawMaterialsFormProps } from '../types/rawMaterials.types';

export default function RawStep04RapidlyRenewableForm({ initialData, readOnly = false, onChange }: RawMaterialsFormProps) {
  return <RawStepScaffold title="Rapidly Renewable Materials" readOnly={readOnly} initialData={initialData} onChange={onChange} />;
}
