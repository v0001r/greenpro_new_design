import { describe, expect, it, vi } from 'vitest';
import {
  mapWithConcurrency,
  resolveBulkPreviewGeography,
  type BulkPreviewProduct,
} from './bulkProductPreviewValidation';

function product(name: string, countryName: string): BulkPreviewProduct {
  return {
    productName: name,
    productDetails: 'Detail',
    fieldErrors: {},
    plants: [
      {
        plantName: 'Plant',
        plantLocation: 'Address',
        countryName,
        stateName: 'State',
        city: 'City',
        fieldErrors: {},
      },
    ],
  };
}

describe('mapWithConcurrency', () => {
  it('maps all items with a concurrency cap', async () => {
    let inFlight = 0;
    let maxInFlight = 0;

    const results = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (value) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight -= 1;
      return value * 2;
    });

    expect(results).toEqual([2, 4, 6, 8, 10]);
    expect(maxInFlight).toBeLessThanOrEqual(2);
  });
});

describe('resolveBulkPreviewGeography', () => {
  it('reports progress while resolving products', async () => {
    const loadStates = vi.fn(async () => [{ _id: 'state-1', name: 'Karnataka' }]);
    const onProgress = vi.fn();

    await resolveBulkPreviewGeography(
      [product('A', 'India'), product('B', 'India'), product('C', 'India')],
      {
        countries: [{ _id: 'country-1', name: 'India' }],
        searchCountry: async () => null,
        loadStates,
      },
      { geographyConcurrency: 2, onProgress }
    );

    expect(loadStates).toHaveBeenCalledTimes(1);
    expect(onProgress).toHaveBeenCalled();
    expect(onProgress.mock.calls.at(-1)).toEqual([3, 3]);
  });
});
