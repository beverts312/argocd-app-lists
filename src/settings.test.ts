import {describe, expect, it, vi} from 'vitest';
import {ENABLED_KEY, Settings} from './settings';

const memory = () => {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
};

describe('Settings', () => {
  it('is disabled by default', () => {
    expect(new Settings(() => memory()).enabled()).toBe(false);
  });

  it('persists and notifies on change', () => {
    const kv = memory();
    const s = new Settings(() => kv);
    const fn = vi.fn();
    s.subscribe(fn);
    s.setEnabled(true);
    expect(s.enabled()).toBe(true);
    expect(kv.data[ENABLED_KEY]).toBe('true');
    expect(fn).toHaveBeenCalledTimes(1);
    s.setEnabled(false);
    expect(s.enabled()).toBe(false);
  });

  it('stays disabled when storage is unavailable', () => {
    const s = new Settings(() => null);
    s.setEnabled(true);
    expect(s.enabled()).toBe(false);
  });
});

describe('Settings.forceEnabled', () => {
  it('reports enabled regardless of storage', () => {
    const s = new Settings(() => memory());
    s.forceEnabled();
    expect(s.enabled()).toBe(true);
  });
});
