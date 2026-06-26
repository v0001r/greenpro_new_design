'use client';

import type { ComponentType } from 'react';
import type { RawMaterialsFormProps, RawMaterialsStepId } from '../types/rawMaterials.types';
import RawStep01HazardousSubstancesForm from '../forms/RawStep01HazardousSubstancesForm';
import RawStep02RecycledContentForm from '../forms/RawStep02RecycledContentForm';
import RawStep03RegionalMaterialsForm from '../forms/RawStep03RegionalMaterialsForm';
import RawStep04RapidlyRenewableForm from '../forms/RawStep04RapidlyRenewableForm';
import RawStep05GreenSupplyChainForm from '../forms/RawStep05GreenSupplyChainForm';
import RawStep06FormaldehydeEliminationForm from '../forms/RawStep06FormaldehydeEliminationForm';
import RawStep07SolarRecoveryForm from '../forms/RawStep07SolarRecoveryForm';
import RawStep08OzoneGwpEliminationForm from '../forms/RawStep08OzoneGwpEliminationForm';
import RawStep09FlameRetardantsEliminationForm from '../forms/RawStep09FlameRetardantsEliminationForm';
import RawStep10ProhibitedSolventsEliminationForm from '../forms/RawStep10ProhibitedSolventsEliminationForm';
import RawStep11QuarryingImpactReductionForm from '../forms/RawStep11QuarryingImpactReductionForm';
import RawStep12AlternativeRawMaterialsForm from '../forms/RawStep12AlternativeRawMaterialsForm';
import RawStep13RawMixOptimizationForm from '../forms/RawStep13RawMixOptimizationForm';
import RawStep14AdditivesForm from '../forms/RawStep14AdditivesForm';
import RawStep15RmcAlternativeMaterialsForm from '../forms/RawStep15RmcAlternativeMaterialsForm';

interface RawMaterialsStepRendererProps extends RawMaterialsFormProps {
  stepId: RawMaterialsStepId;
}

const STEP_COMPONENTS: Record<RawMaterialsStepId, ComponentType<RawMaterialsFormProps>> = {
  1: RawStep01HazardousSubstancesForm,
  2: RawStep02RecycledContentForm,
  3: RawStep03RegionalMaterialsForm,
  4: RawStep04RapidlyRenewableForm,
  5: RawStep05GreenSupplyChainForm,
  6: RawStep06FormaldehydeEliminationForm,
  7: RawStep07SolarRecoveryForm,
  8: RawStep08OzoneGwpEliminationForm,
  9: RawStep09FlameRetardantsEliminationForm,
  10: RawStep10ProhibitedSolventsEliminationForm,
  11: RawStep11QuarryingImpactReductionForm,
  12: RawStep12AlternativeRawMaterialsForm,
  13: RawStep13RawMixOptimizationForm,
  14: RawStep14AdditivesForm,
  15: RawStep15RmcAlternativeMaterialsForm,
};

export default function RawMaterialsStepRenderer({ stepId, ...formProps }: RawMaterialsStepRendererProps) {
  const StepComponent = STEP_COMPONENTS[stepId];
  return <StepComponent {...formProps} />;
}
