export interface BulkExcelProductRow {
  [key: string]: unknown;
}

export interface ParsedBulkPlant {
  plantName: string;
  plantLocation: string;
  countryName: string;
  stateName: string;
  city: string;
}

export interface ParsedBulkProduct {
  productName: string;
  productDetails: string;
  plants: ParsedBulkPlant[];
}

export interface BulkExcelParseResult {
  products: ParsedBulkProduct[];
  excludedPlantCount: number;
}

const PLANT_COLUMN_BASES = ['plant name', 'plant address', 'country', 'state', 'city'] as const;

function normalizeHeader(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function getColumnValue(row: BulkExcelProductRow, possibleKeys: string[]): string {
  for (const key of possibleKeys) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }

  const rowKeys = Object.keys(row);
  for (const possibleKey of possibleKeys) {
    const normalizedPossibleKey = normalizeHeader(possibleKey);
    const foundKey = rowKeys.find((key) => normalizeHeader(key) === normalizedPossibleKey);
    if (foundKey && row[foundKey] !== undefined && row[foundKey] !== null && String(row[foundKey]).trim() !== '') {
      return String(row[foundKey]).trim();
    }
  }

  return '';
}

function buildIndexedLabels(base: string, index: number): string[] {
  const labels = [`${base} ${index}`, `${base.toLowerCase()} ${index}`];
  if (index === 1) {
    labels.push(base, base.toLowerCase());
  }
  return labels;
}

function isEmptyExcelRow(row: BulkExcelProductRow): boolean {
  return Object.values(row).every(
    (value) => value === undefined || value === null || String(value).trim() === ''
  );
}

function discoverPlantIndices(row: BulkExcelProductRow): number[] {
  const indices = new Set<number>();

  for (const key of Object.keys(row)) {
    const normalized = normalizeHeader(key);
    for (const base of PLANT_COLUMN_BASES) {
      const numberedMatch = normalized.match(new RegExp(`^${base} (\\d+)$`));
      if (numberedMatch) {
        indices.add(Number(numberedMatch[1]));
        break;
      }
      if (normalized === base) {
        indices.add(1);
        break;
      }
    }
  }

  return Array.from(indices).sort((a, b) => a - b);
}

function createEmptyPlant(): ParsedBulkPlant {
  return {
    plantName: '',
    plantLocation: '',
    countryName: '',
    stateName: '',
    city: '',
  };
}

function parsePlantsFromRow(row: BulkExcelProductRow): ParsedBulkPlant[] {
  const plantIndices = discoverPlantIndices(row);
  if (plantIndices.length === 0) {
    return [];
  }

  const plants: ParsedBulkPlant[] = [];

  for (const plantIndex of plantIndices) {
    const plantName = getColumnValue(row, buildIndexedLabels('PLANT NAME', plantIndex));
    const plantLocation = getColumnValue(row, buildIndexedLabels('PLANT ADDRESS', plantIndex));
    const countryName = getColumnValue(row, buildIndexedLabels('COUNTRY', plantIndex));
    const stateName = getColumnValue(row, buildIndexedLabels('STATE', plantIndex));
    const city = getColumnValue(row, buildIndexedLabels('CITY', plantIndex));

    const hasAnyPlantData = Boolean(
      plantName || plantLocation || countryName || stateName || city
    );
    if (!hasAnyPlantData) {
      continue;
    }

    plants.push({
      plantName,
      plantLocation,
      countryName,
      stateName,
      city,
    });
  }

  return plants;
}

export function parseBulkProductExcelRows(rows: BulkExcelProductRow[]): BulkExcelParseResult {
  const products: ParsedBulkProduct[] = [];

  for (const row of rows) {
    if (isEmptyExcelRow(row)) {
      continue;
    }

    const productName = getColumnValue(row, ['Product Name', 'product name', 'PRODUCT NAME']);
    const productDetails = getColumnValue(row, ['Product Details', 'product details', 'PRODUCT DETAILS']);
    const plants = parsePlantsFromRow(row);

    products.push({
      productName,
      productDetails,
      plants: plants.length > 0 ? plants : [createEmptyPlant()],
    });
  }

  return {
    products,
    excludedPlantCount: 0,
  };
}
