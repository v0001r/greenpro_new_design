import { normalizePlantAddressForSubmit } from '@/lib/plantAddressValidation';
import { normalizePlantNameForSubmit } from '@/lib/plantNameValidation';

export interface PlantRowValidationInput {
  plantName: string;
  plantLocation: string;
  countryId: string;
  stateId: string;
  city: string;
}

export type PlantRowCollectionError =
  | { kind: 'atLeastOne'; message: string }
  | { kind: 'emptyRow'; index: number; message: string }
  | { kind: 'duplicateName'; index: number; message: string }
  | { kind: 'duplicateAddress'; index: number; message: string };

export const AT_LEAST_ONE_PLANT_MESSAGE = 'At least one manufacturing unit is required';
export const EMPTY_PLANT_ROW_MESSAGE = 'Complete this manufacturing row or remove it';
export const DUPLICATE_PLANT_NAME_MESSAGE = 'Duplicate plant name is not allowed';
export const DUPLICATE_PLANT_ADDRESS_MESSAGE = 'Duplicate plant address is not allowed';
export const DUPLICATE_PRODUCT_NAME_IN_FILE_MESSAGE =
  'This product name appears more than once in the uploaded file';
export const AT_LEAST_ONE_PLANT_REQUIRED_MESSAGE = 'At least one plant is required';

export function isPlantRowEmpty(plant: PlantRowValidationInput): boolean {
  return (
    !plant.plantName.trim()
    && !plant.plantLocation.trim()
    && !plant.countryId.trim()
    && !plant.stateId.trim()
    && !plant.city.trim()
  );
}

/** First row is always required; extra rows are optional until the user enters any field. */
export function shouldValidatePlantRow(plant: PlantRowValidationInput, index: number): boolean {
  if (index === 0) return true;
  return !isPlantRowEmpty(plant);
}

export function filterPlantsForSubmit<T extends PlantRowValidationInput>(plants: T[]): T[] {
  return plants.filter((plant, index) => index === 0 || !isPlantRowEmpty(plant));
}

function compareKey(value: string): string {
  return value.trim().toLowerCase();
}

export function getPlantRowsCollectionValidationErrors(
  plants: PlantRowValidationInput[]
): PlantRowCollectionError[] {
  const errors: PlantRowCollectionError[] = [];

  if (!plants.length) {
    errors.push({ kind: 'atLeastOne', message: AT_LEAST_ONE_PLANT_MESSAGE });
    return errors;
  }

  for (let index = 1; index < plants.length; index += 1) {
    if (isPlantRowEmpty(plants[index])) {
      errors.push({ kind: 'emptyRow', index, message: EMPTY_PLANT_ROW_MESSAGE });
    }
  }

  const nameSeen = new Map<string, number>();
  for (let index = 0; index < plants.length; index += 1) {
    const key = compareKey(normalizePlantNameForSubmit(plants[index].plantName));
    if (!key) continue;
    if (nameSeen.has(key)) {
      errors.push({ kind: 'duplicateName', index, message: DUPLICATE_PLANT_NAME_MESSAGE });
    } else {
      nameSeen.set(key, index);
    }
  }

  const addressSeen = new Map<string, number>();
  for (let index = 0; index < plants.length; index += 1) {
    const key = compareKey(normalizePlantAddressForSubmit(plants[index].plantLocation));
    if (!key) continue;
    if (addressSeen.has(key)) {
      errors.push({ kind: 'duplicateAddress', index, message: DUPLICATE_PLANT_ADDRESS_MESSAGE });
    } else {
      addressSeen.set(key, index);
    }
  }

  return errors;
}
