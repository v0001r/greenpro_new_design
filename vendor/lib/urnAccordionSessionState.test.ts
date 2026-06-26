import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  persistUrnIntroMap,
  persistUrnIntroOpen,
  readUrnIntroMap,
  readUrnIntroOpen,
} from './urnAccordionSessionState';

const storage = new Map<string, string>();

describe('urnAccordionSessionState intro persistence', () => {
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

  it('persists single intro open/closed', () => {
    persistUrnIntroOpen('product-design', 'URN-1', false);
    expect(readUrnIntroOpen('product-design', 'URN-1')).toBe(false);
    persistUrnIntroOpen('product-design', 'URN-1', true);
    expect(readUrnIntroOpen('product-design', 'URN-1')).toBe(true);
  });

  it('persists intro map per section', () => {
    persistUrnIntroMap('raw-materials-intros', 'URN-2', {
      main: true,
      hazardous: false,
    });
    expect(readUrnIntroMap('raw-materials-intros', 'URN-2')).toEqual({
      main: true,
      hazardous: false,
    });
  });
});
