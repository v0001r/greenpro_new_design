import { getCityValidationError } from '@/lib/cityValidation';
import { getPlantAddressValidationError, normalizePlantAddressForSubmit } from '@/lib/plantAddressValidation';
import {
  AT_LEAST_ONE_PLANT_REQUIRED_MESSAGE,
  DUPLICATE_PLANT_ADDRESS_MESSAGE,
  DUPLICATE_PLANT_NAME_MESSAGE,
  DUPLICATE_PRODUCT_NAME_IN_FILE_MESSAGE,
} from '@/lib/plantRowsValidation';
import { getPlantNameValidationError, normalizePlantNameForSubmit } from '@/lib/plantNameValidation';
import { getProductDescriptionValidationError, sanitizeProductDescriptionInput } from '@/lib/productDescriptionValidation';
import {
  applyProductNameLiveInput,
  getProductNameValidationError,
  normalizeProductNameForSubmit,
} from '@/lib/productNameValidation';
import type { ParsedBulkProduct } from '@/lib/bulkProductExcelParser';

export type BulkPlantField = 'plantName' | 'plantLocation' | 'countryName' | 'stateName' | 'city';
export type BulkProductField = 'productName' | 'productDetails' | 'plants';

export interface BulkPreviewPlant {
  plantName: string;
  plantLocation: string;
  countryName: string;
  stateName: string;
  city: string;
  countryId?: string;
  stateId?: string;
  fieldErrors: Partial<Record<BulkPlantField, string>>;
}

export interface BulkPreviewProduct {
  productName: string;
  productDetails: string;
  plants: BulkPreviewPlant[];
  fieldErrors: Partial<Record<BulkProductField, string>>;
}

interface CountryMasterRecord {
  _id: string;
  name: string;
}

interface StateMasterRecord {
  _id: string;
  name: string;
  countryId?: string;
}

export interface BulkGeographyMasterContext {
  countries?: CountryMasterRecord[];
  searchCountry: (name: string) => Promise<CountryMasterRecord | null>;
  loadStates: (countryId: string) => Promise<StateMasterRecord[]>;
  searchState?: (name: string, countryId: string) => Promise<StateMasterRecord | null>;
}

export type BulkPreviewValidationOptions = {
  onlyProductIndices?: number[];
  onProgress?: (completed: number, total: number) => void;
  /** Max products resolved in parallel during geography checks (default 8). */
  geographyConcurrency?: number;
};

const DEFAULT_GEOGRAPHY_CONCURRENCY = 8;

function compareKey(value: string): string {
  return value.trim().toLowerCase();
}

export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const limit = Math.max(1, Math.min(concurrency, items.length));
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await mapper(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: limit }, () => worker()));
  return results;
}

function normalizeGeographicName(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]/gi, '')
    .toLowerCase();
}

function setFieldError<T extends string>(
  errors: Partial<Record<T, string>>,
  field: T,
  message: string | undefined
) {
  if (message) {
    errors[field] = message;
    return;
  }
  delete errors[field];
}

export function getBulkStateNameFormatError(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return 'State is required';
  if (!/^[A-Za-z ]+$/.test(trimmed)) {
    return 'State can contain only letters and spaces';
  }
  if (/\s{2,}/.test(trimmed)) return 'Only one space is allowed at a time';
  return undefined;
}

export function applyBulkPreviewProductNameChange(raw: string): {
  productName: string;
  liveError?: string;
} {
  const { value, error } = applyProductNameLiveInput(raw);
  return { productName: value, liveError: error };
}

export function createBulkPreviewProducts(parsedProducts: ParsedBulkProduct[]): BulkPreviewProduct[] {
  return parsedProducts.map((product) => ({
    productName: product.productName,
    productDetails: product.productDetails,
    fieldErrors: {},
    plants: product.plants.map((plant) => ({
      plantName: plant.plantName,
      plantLocation: plant.plantLocation,
      countryName: plant.countryName,
      stateName: plant.stateName,
      city: plant.city,
      fieldErrors: {},
    })),
  }));
}

function findStateInMaster(states: StateMasterRecord[], stateName: string): StateMasterRecord | null {
  const normalized = normalizeGeographicName(stateName);
  return states.find((state) => normalizeGeographicName(state.name) === normalized) ?? null;
}

function findCountryInMaster(
  countries: CountryMasterRecord[],
  countryName: string
): CountryMasterRecord | null {
  const normalized = normalizeGeographicName(countryName);
  return countries.find((country) => normalizeGeographicName(country.name) === normalized) ?? null;
}

function isGeographicNameAccepted(input: string, masterName: string): boolean {
  return normalizeGeographicName(input) === normalizeGeographicName(masterName);
}

async function resolveCountryFromMaster(
  countryName: string,
  countries: CountryMasterRecord[] | undefined,
  searchCountry: (name: string) => Promise<CountryMasterRecord | null>
): Promise<CountryMasterRecord | null> {
  const trimmed = countryName.trim();
  if (!trimmed) return null;

  const fromMaster = countries?.length ? findCountryInMaster(countries, trimmed) : null;
  if (fromMaster) return fromMaster;

  // Full country list is already loaded — fail fast instead of slow search API per typo.
  if (countries?.length) {
    return null;
  }

  const searched = await searchCountry(trimmed);
  if (!searched) return null;

  return isGeographicNameAccepted(trimmed, searched.name) ? searched : null;
}

function applyStateMasterValidation(
  plant: BulkPreviewPlant,
  country: CountryMasterRecord | null,
  states: StateMasterRecord[]
) {
  const stateFormatError = getBulkStateNameFormatError(plant.stateName);
  if (stateFormatError) {
    setFieldError(plant.fieldErrors, 'stateName', stateFormatError);
    return;
  }

  if (!country) {
    setFieldError(
      plant.fieldErrors,
      'stateName',
      `Please enter a valid country before we can check state "${plant.stateName.trim()}"`
    );
    return;
  }

  if (!states.length) {
    setFieldError(
      plant.fieldErrors,
      'stateName',
      `We do not have states listed for ${country.name}`
    );
    return;
  }

  const matchedState = findStateInMaster(states, plant.stateName);
  if (!matchedState) {
    setFieldError(
      plant.fieldErrors,
      'stateName',
      `State "${plant.stateName.trim()}" is not listed for ${country.name}`
    );
    return;
  }

  plant.stateId = matchedState._id;
  plant.stateName = matchedState.name;
  setFieldError(plant.fieldErrors, 'stateName', undefined);
}

function validateProductDuplicates(product: BulkPreviewProduct) {
  const nameSeen = new Map<string, number>();
  product.plants.forEach((plant, index) => {
    const key = compareKey(normalizePlantNameForSubmit(plant.plantName));
    if (!key) return;
    if (nameSeen.has(key)) {
      setFieldError(plant.fieldErrors, 'plantName', DUPLICATE_PLANT_NAME_MESSAGE);
    } else {
      nameSeen.set(key, index);
    }
  });

  const addressSeen = new Map<string, number>();
  product.plants.forEach((plant, index) => {
    const key = compareKey(normalizePlantAddressForSubmit(plant.plantLocation));
    if (!key) return;
    if (addressSeen.has(key)) {
      setFieldError(plant.fieldErrors, 'plantLocation', DUPLICATE_PLANT_ADDRESS_MESSAGE);
    } else {
      addressSeen.set(key, index);
    }
  });
}

function validateDuplicateProductNamesInFile(products: BulkPreviewProduct[]) {
  const seen = new Map<string, number>();

  products.forEach((product, index) => {
    const key = compareKey(normalizeProductNameForSubmit(product.productName));
    if (!key) return;

    if (seen.has(key)) {
      setFieldError(product.fieldErrors, 'productName', DUPLICATE_PRODUCT_NAME_IN_FILE_MESSAGE);
      const firstIndex = seen.get(key)!;
      setFieldError(products[firstIndex].fieldErrors, 'productName', DUPLICATE_PRODUCT_NAME_IN_FILE_MESSAGE);
    } else {
      seen.set(key, index);
    }
  });
}

export function runBulkPreviewFieldValidations(products: BulkPreviewProduct[]): BulkPreviewProduct[] {
  const nextProducts = products.map((product) => {
    const nextProduct: BulkPreviewProduct = {
      ...product,
      fieldErrors: {},
      plants: product.plants.map((plant) => ({
        ...plant,
        fieldErrors: {},
      })),
    };

    setFieldError(nextProduct.fieldErrors, 'productName', getProductNameValidationError(nextProduct.productName));
    setFieldError(
      nextProduct.fieldErrors,
      'productDetails',
      getProductDescriptionValidationError(nextProduct.productDetails)
    );

    if (nextProduct.plants.length === 0) {
      setFieldError(nextProduct.fieldErrors, 'plants', AT_LEAST_ONE_PLANT_REQUIRED_MESSAGE);
    }

    nextProduct.plants.forEach((plant) => {
      setFieldError(plant.fieldErrors, 'plantName', getPlantNameValidationError(plant.plantName));
      setFieldError(plant.fieldErrors, 'plantLocation', getPlantAddressValidationError(plant.plantLocation));
      setFieldError(plant.fieldErrors, 'city', getCityValidationError(plant.city));
      setFieldError(
        plant.fieldErrors,
        'countryName',
        plant.countryName.trim() ? undefined : 'Country is required'
      );
      setFieldError(plant.fieldErrors, 'stateName', getBulkStateNameFormatError(plant.stateName));
    });

    validateProductDuplicates(nextProduct);
    return nextProduct;
  });

  validateDuplicateProductNamesInFile(nextProducts);
  return nextProducts;
}

export async function resolveBulkPreviewGeography(
  products: BulkPreviewProduct[],
  geography: BulkGeographyMasterContext,
  options?: Pick<BulkPreviewValidationOptions, 'onProgress' | 'geographyConcurrency'>
): Promise<BulkPreviewProduct[]> {
  const countryCache = new Map<string, CountryMasterRecord | null>();
  const countryInflight = new Map<string, Promise<CountryMasterRecord | null>>();
  const statesCache = new Map<string, StateMasterRecord[]>();
  const statesInflight = new Map<string, Promise<StateMasterRecord[]>>();
  const concurrency = options?.geographyConcurrency ?? DEFAULT_GEOGRAPHY_CONCURRENCY;
  const total = products.length;
  let completed = 0;

  const reportProgress = () => {
    options?.onProgress?.(completed, total);
  };

  const getCountry = async (countryName: string) => {
    const key = compareKey(countryName);
    if (countryCache.has(key)) {
      return countryCache.get(key) ?? null;
    }
    const pending = countryInflight.get(key);
    if (pending) return pending;

    const promise = resolveCountryFromMaster(
      countryName,
      geography.countries,
      geography.searchCountry
    ).then((country) => {
      countryCache.set(key, country);
      countryInflight.delete(key);
      return country;
    });
    countryInflight.set(key, promise);
    return promise;
  };

  const getStates = async (countryId: string) => {
    if (statesCache.has(countryId)) {
      return statesCache.get(countryId) ?? [];
    }
    const pending = statesInflight.get(countryId);
    if (pending) return pending;

    const promise = geography.loadStates(countryId).then((states) => {
      statesCache.set(countryId, states);
      statesInflight.delete(countryId);
      return states;
    });
    statesInflight.set(countryId, promise);
    return promise;
  };

  const resolvePlant = async (plant: BulkPreviewPlant): Promise<BulkPreviewPlant> => {
    const resolvedPlant: BulkPreviewPlant = {
      ...plant,
      countryId: undefined,
      stateId: undefined,
      fieldErrors: { ...plant.fieldErrors },
    };

    const countryName = resolvedPlant.countryName.trim();
    if (!countryName) {
      setFieldError(resolvedPlant.fieldErrors, 'countryName', 'Country is required');
      applyStateMasterValidation(resolvedPlant, null, []);
      return resolvedPlant;
    }

    const country = await getCountry(countryName);
    if (!country) {
      setFieldError(
        resolvedPlant.fieldErrors,
        'countryName',
        `Country "${countryName}" is not listed in our country list`
      );
    } else {
      resolvedPlant.countryId = country._id;
      resolvedPlant.countryName = country.name;
      setFieldError(resolvedPlant.fieldErrors, 'countryName', undefined);
    }

    const states = country ? await getStates(country._id) : [];
    applyStateMasterValidation(resolvedPlant, country, states);
    return resolvedPlant;
  };

  const resolved = await mapWithConcurrency(products, concurrency, async (product, index) => {
    const row = {
      ...product,
      plants: await Promise.all(product.plants.map((plant) => resolvePlant(plant))),
    };
    completed = index + 1;
    reportProgress();
    return row;
  });

  return resolved;
}

export function getFirstBulkPreviewSubmitError(products: BulkPreviewProduct[]): string | null {
  for (const product of products) {
    for (const [field, message] of Object.entries(product.fieldErrors) as [BulkProductField, string][]) {
      if (message) {
        return `${product.productName}: ${message}`;
      }
    }

    for (let plantIndex = 0; plantIndex < product.plants.length; plantIndex += 1) {
      const plant = product.plants[plantIndex];
      const plantLabel = plant.plantName.trim() || `plant ${plantIndex + 1}`;

      for (const [field, message] of Object.entries(plant.fieldErrors) as [BulkPlantField, string][]) {
        if (message) {
          return `${product.productName}, ${plantLabel}: ${message}`;
        }
      }
    }

    for (let plantIndex = 0; plantIndex < product.plants.length; plantIndex += 1) {
      const plant = product.plants[plantIndex];
      const plantLabel = plant.plantName.trim() || `plant ${plantIndex + 1}`;

      if (!plant.countryId) {
        return `${product.productName}, ${plantLabel}: Please choose a country from the list`;
      }
      if (!plant.stateId) {
        return `${product.productName}, ${plantLabel}: Please choose a state from the list`;
      }
    }
  }

  return null;
}

export function bulkPreviewHasBlockingErrors(products: BulkPreviewProduct[]): boolean {
  return getFirstBulkPreviewSubmitError(products) !== null;
}

export function countBulkPreviewIssues(products: BulkPreviewProduct[]): number {
  let count = 0;

  for (const product of products) {
    count += Object.values(product.fieldErrors).filter(Boolean).length;
    for (const plant of product.plants) {
      count += Object.values(plant.fieldErrors).filter(Boolean).length;
    }
  }

  return count;
}

export async function validateBulkPreviewProducts(
  products: BulkPreviewProduct[],
  geography: BulkGeographyMasterContext,
  options?: BulkPreviewValidationOptions
): Promise<BulkPreviewProduct[]> {
  const onlyResolve = options?.onlyProductIndices?.length
    ? new Set(options.onlyProductIndices)
    : null;

  if (onlyResolve?.size) {
    const nextProducts = products.map((product) => ({
      ...product,
      fieldErrors: { ...product.fieldErrors },
      plants: product.plants.map((plant) => ({
        ...plant,
        fieldErrors: { ...plant.fieldErrors },
      })),
    }));

    for (const index of onlyResolve) {
      const product = nextProducts[index];
      if (!product) continue;
      const [withFieldRules] = runBulkPreviewFieldValidations([product]);
      const [resolved] = await resolveBulkPreviewGeography([withFieldRules], geography, options);
      nextProducts[index] = resolved;
    }

    validateDuplicateProductNamesInFile(nextProducts);
    return nextProducts;
  }

  const withFieldRules = runBulkPreviewFieldValidations(products);
  return resolveBulkPreviewGeography(withFieldRules, geography, options);
}
