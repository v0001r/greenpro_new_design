import { describe, expect, it } from 'vitest';

import { readRenewProcessStatus } from '@/lib/renew/renewProcessSaveStatus';

describe('readRenewProcessStatus', () => {
  it('reads nested block status from details', () => {
    const status = readRenewProcessStatus(
      {
        items: [{ process_manufacturing: { processManufacturingStatus: 1 } }],
      },
      null,
      ['process_manufacturing'],
      'processManufacturingStatus'
    );
    expect(status).toBe(1);
  });

  it('reads flat status from the primary row', () => {
    const status = readRenewProcessStatus(
      {
        items: [{ processManufacturingStatus: 1 }],
      },
      null,
      ['process_manufacturing'],
      'processManufacturingStatus'
    );
    expect(status).toBe(1);
  });

  it('reads status from quick-view product_details', () => {
    const status = readRenewProcessStatus(
      null,
      {
        product_details: { process_innovation: { processInnovationStatus: 1 } },
      },
      ['process_innovation'],
      'processInnovationStatus'
    );
    expect(status).toBe(1);
  });
});
