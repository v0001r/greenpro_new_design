import { describe, expect, it } from 'vitest';
import {
  formatPlantCertificateLocation,
  getCertificateLocationsForProduct,
  getManufacturingUnitsCount,
} from '@/lib/vendorCertifiedProducts';
import { resolveCertificatePlantsForEoi } from '@/lib/vendorCertifiedCertificateDownload';
import type { EOIProduct } from '@/services/product.service';

describe('certificate plant locations', () => {
  it('formats plant location from plant row fields', () => {
    expect(
      formatPlantCertificateLocation({
        plantLocation: 'Plot 12',
        city: 'Hyderabad',
        stateName: 'Telangana',
      })
    ).toBe('Plot 12, Hyderabad, Telangana');
  });

  it('returns one location per plant on the product', () => {
    const product = {
      _id: '1',
      productName: 'Steel',
      plants: [
        { plantName: 'Plant A', plantLocation: 'Address A', city: 'City A', stateName: 'State A' },
        { plantName: 'Plant B', plantLocation: 'Address B', city: 'City B', stateName: 'State B' },
      ],
      hpUnits: 2,
    } as EOIProduct;

    expect(getCertificateLocationsForProduct(product)).toEqual([
      'Address A, City A, State A',
      'Address B, City B, State B',
    ]);
    expect(getManufacturingUnitsCount(product)).toBe(2);
  });

  it('falls back to product-level location when plants are missing', () => {
    const product = {
      _id: '1',
      productName: 'Steel',
      city: 'Chennai',
      state: 'Tamil Nadu',
      hpUnits: 1,
    } as EOIProduct;

    expect(getCertificateLocationsForProduct(product)).toEqual(['Chennai, Tamil Nadu']);
  });

  it('resolves plant names for the download picker', async () => {
    const product = {
      _id: '1',
      productName: 'Steel',
      plants: [
        { plantName: 'Plant A', plantLocation: 'Address A', city: 'City A', stateName: 'State A' },
        { plantName: 'Plant B', plantLocation: 'Address B', city: 'City B', stateName: 'State B' },
      ],
      hpUnits: 2,
    } as EOIProduct;

    await expect(resolveCertificatePlantsForEoi(product, 'EOI-1', 'URN-1')).resolves.toEqual([
      {
        plantId: 'plant-1',
        plantName: 'Plant A',
        location: 'Address A, City A, State A',
      },
      {
        plantId: 'plant-2',
        plantName: 'Plant B',
        location: 'Address B, City B, State B',
      },
    ]);
  });
});
