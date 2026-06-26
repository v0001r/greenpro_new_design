import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  persistRenewIntroOpen,
  readRenewIntroOpen,
  persistRenewIntroMap,
  readRenewIntroMap,
  persistRenewUnitsOpenMap,
  readRenewUnitsOpenMap,
  applyRenewUnitsOpenMap,
} from './renewAccordionSessionState';

const storage = new Map<string, string>();

describe('renewAccordionSessionState', () => {
  beforeEach(() => {
    storage.clear();
    vi.stubGlobal('window', {});
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
      clear: () => {
        storage.clear();
      },
    });
  });

  it('persists intro open state scoped by urn and renewal cycle', () => {
    persistRenewIntroOpen('pp', 'URN-1', true, 'cycle-a');
    expect(readRenewIntroOpen('pp', 'URN-1', 'cycle-a')).toBe(true);
    expect(readRenewIntroOpen('pp', 'URN-1', 'cycle-b')).toBeNull();
  });

  it('persists manufacturing intro map', () => {
    persistRenewIntroMap('mp-intros', 'URN-1', { energy: true, water: false, renewable: false }, 'cycle-a');
    expect(readRenewIntroMap('mp-intros', 'URN-1', 'cycle-a')).toEqual({
      energy: true,
      water: false,
      renewable: false,
    });
  });

  it('applies stored unit open map after hydrate', () => {
    persistRenewUnitsOpenMap(
      'mp',
      'URN-1',
      [
        { id: 'mp-unit-db-15', isOpen: true, processMpManufacturingUnitId: 15 },
        { id: 'mp-unit-db-16', isOpen: false, processMpManufacturingUnitId: 16 },
      ],
      'cycle-a'
    );

    const restored = applyRenewUnitsOpenMap(
      'URN-1',
      'mp',
      [
        { id: 'mp-unit-db-15', isOpen: false, processMpManufacturingUnitId: 15 },
        { id: 'mp-unit-db-16', isOpen: false, processMpManufacturingUnitId: 16 },
      ],
      'cycle-a'
    );

    expect(restored[0]?.isOpen).toBe(true);
    expect(restored[1]?.isOpen).toBe(false);
    expect(readRenewUnitsOpenMap('mp', 'URN-1', 'cycle-a')).toEqual({
      'mp-db:15': true,
      'mp-db:16': false,
    });
  });

  it('reads legacy urn-only intro key when cycle-scoped key is absent', () => {
    storage.set('renew-pp-intro-open:URN-legacy', '1');
    expect(readRenewIntroOpen('pp', 'URN-legacy')).toBe(true);
  });
});
