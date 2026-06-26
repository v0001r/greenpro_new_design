"use client";

import type { ReadOnlyUrnDocumentRow } from "../urn-process-blocks";
import { GenericRawMaterialStep } from "./GenericRawMaterialStep";

type StepProps = {
  details: string;
  docs: ReadOnlyUrnDocumentRow[];
  comment: string;
  onCommentChange: (value: string) => void;
  onSaveComment: () => void;
  savingComment?: boolean;
};

export function Step02RecycledContent(props: StepProps) {
  return <GenericRawMaterialStep stepId={2} title="Recycled Content" {...props} />;
}
export function Step03RapidlyRenewableMaterials(props: StepProps) {
  return <GenericRawMaterialStep stepId={3} title="Rapidly Renewable Materials" {...props} />;
}
export function Step04RegionalMaterials(props: StepProps) {
  return <GenericRawMaterialStep stepId={4} title="Regional Materials" {...props} />;
}
export function Step05Additives(props: StepProps) {
  return <GenericRawMaterialStep stepId={5} title="Additives" {...props} />;
}
export function Step06OptimizationOfRawMix(props: StepProps) {
  return <GenericRawMaterialStep stepId={6} title="Optimization of Raw Mix" {...props} />;
}
export function Step07GreenSupplyChain(props: StepProps) {
  return <GenericRawMaterialStep stepId={7} title="Green Supply Chain" {...props} />;
}
export function Step08EliminationOfFormaldehyde(props: StepProps) {
  return <GenericRawMaterialStep stepId={8} title="Elimination of Formaldehyde" {...props} />;
}
export function Step09EliminationOfOzoneDepletingSubstances(props: StepProps) {
  return <GenericRawMaterialStep stepId={9} title="Elimination of Ozone Depleting / Global Warming Substances" {...props} />;
}
export function Step10EliminationOfProhibitedFlameRetardants(props: StepProps) {
  return <GenericRawMaterialStep stepId={10} title="Elimination of Prohibited Flame Retardants" {...props} />;
}
export function Step11EliminationOfProhibitedFlameSolvents(props: StepProps) {
  return <GenericRawMaterialStep stepId={11} title="Elimination of Prohibited Flame Solvents" {...props} />;
}
export function Step12Recovery(props: StepProps) {
  return <GenericRawMaterialStep stepId={12} title="Recovery" {...props} />;
}
export function Step13ReduceEnvironmentalImpacts(props: StepProps) {
  return <GenericRawMaterialStep stepId={13} title="Reduce Environmental Impacts" {...props} />;
}
export function Step14Utilization(props: StepProps) {
  return <GenericRawMaterialStep stepId={14} title="Utilization" {...props} />;
}
export function Step15UtilizationRmcAlternativeRawMaterials(props: StepProps) {
  return <GenericRawMaterialStep stepId={15} title="Utilization RMC Alternative Raw Materials" {...props} />;
}

