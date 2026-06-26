import { describe, expect, it } from 'vitest';
import {
  decrementVendorFormBusy,
  getVendorFormBusyDepth,
  incrementVendorFormBusy,
  isPromiseLike,
  runWithVendorFormBusy,
} from './vendorFormBusyStore';

describe('vendorFormBusyStore', () => {
  it('tracks nested busy depth', () => {
    expect(getVendorFormBusyDepth()).toBe(0);
    incrementVendorFormBusy();
    expect(getVendorFormBusyDepth()).toBe(1);
    incrementVendorFormBusy();
    expect(getVendorFormBusyDepth()).toBe(2);
    decrementVendorFormBusy();
    expect(getVendorFormBusyDepth()).toBe(1);
    decrementVendorFormBusy();
    expect(getVendorFormBusyDepth()).toBe(0);
  });

  it('never decrements below zero', () => {
    decrementVendorFormBusy();
    expect(getVendorFormBusyDepth()).toBe(0);
  });

  it('runWithVendorFormBusy restores depth after success and failure', async () => {
    await runWithVendorFormBusy(async () => {
      expect(getVendorFormBusyDepth()).toBe(1);
    });
    expect(getVendorFormBusyDepth()).toBe(0);

    await expect(
      runWithVendorFormBusy(async () => {
        throw new Error('fail');
      })
    ).rejects.toThrow('fail');
    expect(getVendorFormBusyDepth()).toBe(0);
  });

  it('isPromiseLike detects thenables', () => {
    expect(isPromiseLike(Promise.resolve(1))).toBe(true);
    expect(isPromiseLike({ then: () => undefined })).toBe(true);
    expect(isPromiseLike(null)).toBe(false);
    expect(isPromiseLike(42)).toBe(false);
  });
});
