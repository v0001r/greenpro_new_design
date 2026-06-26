import { describe, expect, it } from 'vitest';
import { parseBulkProductExcelRows } from '@/lib/bulkProductExcelParser';
import {
  applyBulkPreviewProductNameChange,
  createBulkPreviewProducts,
  runBulkPreviewFieldValidations,
} from '@/lib/bulkProductPreviewValidation';
import {
  PRODUCT_NAME_MAX_EXCEEDED_MSG,
  PRODUCT_NAME_SPECIAL_CHARS_MSG,
} from '@/lib/productNameValidation';

describe('parseBulkProductExcelRows', () => {
  it('keeps rows with missing product name so validation can surface them', () => {
    const { products } = parseBulkProductExcelRows([
      {
        'Product Details': 'Detail only row',
        'PLANT NAME 1': 'Plant A',
        'PLANT ADDRESS 1': 'Address A',
        COUNTRY: 'India',
        STATE: 'Karnataka',
        CITY: 'Bengaluru',
      },
    ]);

    expect(products).toHaveLength(1);
    expect(products[0].productName).toBe('');
    expect(products[0].productDetails).toBe('Detail only row');
    expect(products[0].plants[0].plantName).toBe('Plant A');
  });

  it('keeps plant rows with missing mandatory plant fields', () => {
    const { products } = parseBulkProductExcelRows([
      {
        'Product Name': 'Widget',
        'Product Details': 'A widget',
        'PLANT NAME 1': 'Plant A',
      },
    ]);

    expect(products).toHaveLength(1);
    expect(products[0].plants[0]).toMatchObject({
      plantName: 'Plant A',
      plantLocation: '',
      countryName: '',
      stateName: '',
      city: '',
    });
  });

  it('adds a placeholder plant row when product row has no plant columns', () => {
    const { products } = parseBulkProductExcelRows([
      {
        'Product Name': 'Widget',
        'Product Details': 'A widget',
      },
    ]);

    expect(products[0].plants).toHaveLength(1);
    expect(products[0].plants[0].plantName).toBe('');
  });
});

describe('bulk preview validation for incomplete excel rows', () => {
  it('surfaces field-level errors for missing mandatory values', () => {
    const parsed = parseBulkProductExcelRows([
      {
        'Product Details': 'Missing product name',
        'PLANT NAME 1': 'Plant A',
      },
    ]);
    const preview = runBulkPreviewFieldValidations(createBulkPreviewProducts(parsed.products));

    expect(preview[0].fieldErrors.productName).toBeTruthy();
    expect(preview[0].plants[0].fieldErrors.plantLocation).toBeTruthy();
    expect(preview[0].plants[0].fieldErrors.countryName).toBeTruthy();
  });

  it('flags product names longer than 75 characters', () => {
    const preview = runBulkPreviewFieldValidations(
      createBulkPreviewProducts([
        {
          productName: 'A'.repeat(76),
          productDetails: 'Details',
          plants: [
            {
              plantName: 'Plant A',
              plantLocation: 'Address A',
              countryName: 'India',
              stateName: 'Karnataka',
              city: 'Bengaluru',
            },
          ],
        },
      ])
    );

    expect(preview[0].fieldErrors.productName).toBe(PRODUCT_NAME_MAX_EXCEEDED_MSG);
  });

  it('flags product names with special characters', () => {
    const preview = runBulkPreviewFieldValidations(
      createBulkPreviewProducts([
        {
          productName: '12 DOOR INDUSTRIAL LOKER SIZE:-915(W)*480(D)*1980(H)',
          productDetails: 'Details',
          plants: [
            {
              plantName: 'Plant A',
              plantLocation: 'Address A',
              countryName: 'India',
              stateName: 'Karnataka',
              city: 'Bengaluru',
            },
          ],
        },
      ])
    );

    expect(preview[0].fieldErrors.productName).toBe(PRODUCT_NAME_SPECIAL_CHARS_MSG);
  });

  it('sanitizes and validates live product name edits', () => {
    const applied = applyBulkPreviewProductNameChange('A'.repeat(80));
    expect(applied.productName).toHaveLength(75);
    expect(applied.liveError).toBe(PRODUCT_NAME_MAX_EXCEEDED_MSG);

    const special = applyBulkPreviewProductNameChange('Widget:-915');
    expect(special.liveError).toBe(PRODUCT_NAME_SPECIAL_CHARS_MSG);
    expect(special.productName).toBe('Widget-915');
  });
});
