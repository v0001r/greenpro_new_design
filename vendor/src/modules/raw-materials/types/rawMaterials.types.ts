'use client';

export type RawMaterialsStepId =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15;

export interface RawMaterialsFormProps {
  initialData?: unknown;
  readOnly?: boolean;
  onChange?: (data: unknown) => void;
}

export interface RawMaterialsStepMeta {
  id: RawMaterialsStepId;
  title: string;
  code: string;
  supportsUpload?: boolean;
  formulaHint?: string;
}

export interface RawMaterialsContainerProps extends RawMaterialsFormProps {
  initialStep?: RawMaterialsStepId;
  categoryRawMaterialForms?: string | null;
  urnStatus?: number;
  canEditStep?: (stepId: RawMaterialsStepId, urnStatus?: number) => boolean;
  onSaveDraft?: (stepId: RawMaterialsStepId, data: unknown) => void;
  onSaveNext?: (stepId: RawMaterialsStepId, data: unknown) => void;
}
