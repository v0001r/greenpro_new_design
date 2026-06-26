import { describe, expect, it } from 'vitest';
import {
  isOpenRenewalCycle,
  pickActiveRenewalCycleId,
  resolveRenewDisplayUrnStatus,
} from './renewCycleContext';

describe('renewCycleContext', () => {
  it('prefers renewContext cycle id when active cycle is completed but context points to new cycle', () => {
    const id = pickActiveRenewalCycleId({
      renewContext: {
        renewalCycleId: 'cycle-2',
        activeRenewalCycle: { id: 'cycle-1', status: 'completed', cycleNo: 1 },
      },
    });
    expect(id).toBe('cycle-2');
  });

  it('uses open active cycle id when in progress', () => {
    const id = pickActiveRenewalCycleId({
      renewContext: {
        renewalCycleId: 'cycle-2',
        activeRenewalCycle: { id: 'cycle-2', status: 'in_progress', cycleNo: 2 },
      },
    });
    expect(id).toBe('cycle-2');
  });

  it('maps global completed status to payment pending when cycle is in progress', () => {
    const status = resolveRenewDisplayUrnStatus({
      urnStatus: 11,
      renewContext: {
        urnStatus: 11,
        activeRenewalCycle: { status: 'in_progress', cycleNo: 2 },
      },
    });
    expect(status).toBe(12);
  });

  it('detects open cycle statuses', () => {
    expect(isOpenRenewalCycle({ status: 'in_progress' })).toBe(true);
    expect(isOpenRenewalCycle({ status: 'completed' })).toBe(false);
  });
});
