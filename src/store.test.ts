import {describe, expect, it, vi} from 'vitest';
import {ListStore, STORAGE_KEY} from './store';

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

const fresh = () => {
  const kv = memory();
  return new ListStore(() => kv);
};

describe('ListStore', () => {
  it('creates, renames and removes lists', () => {
    const store = fresh();
    const l = store.create('  Team A  ');
    expect(store.get(l.id)?.name).toBe('Team A');
    store.rename(l.id, 'Team B');
    expect(store.get(l.id)?.name).toBe('Team B');
    store.remove(l.id);
    expect(store.all()).toEqual([]);
  });

  it('adds apps once and removes them', () => {
    const store = fresh();
    const l = store.create('x');
    const app = {name: 'guestbook', namespace: 'argocd'};
    store.addApp(l.id, app);
    store.addApp(l.id, app);
    expect(store.get(l.id)?.apps).toEqual([app]);
    store.removeApp(l.id, app);
    expect(store.get(l.id)?.apps).toEqual([]);
  });

  it('survives corrupted storage', () => {
    const kv = memory();
    kv.data[STORAGE_KEY] = '{not json';
    expect(new ListStore(() => kv).all()).toEqual([]);
    kv.data[STORAGE_KEY] = '{"a":1}';
    expect(new ListStore(() => kv).all()).toEqual([]);
  });

  it('survives missing or throwing storage', () => {
    expect(new ListStore(() => null).all()).toEqual([]);
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const store = new ListStore(() => throwing);
    expect(store.all()).toEqual([]);
    expect(() => store.create('x')).not.toThrow();
  });

  it('notifies subscribers on change', () => {
    const store = fresh();
    const fn = vi.fn();
    const off = store.subscribe(fn);
    store.create('x');
    expect(fn).toHaveBeenCalledTimes(1);
    off();
    store.create('y');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('round-trips JSON and rejects garbage', () => {
    const a = fresh();
    a.create('one', [{name: 'a', namespace: 'argocd'}]);
    const b = fresh();
    b.importJson(a.exportJson());
    expect(b.all()).toEqual(a.all());
    expect(() => b.importJson('{"x":1}')).toThrow();
    expect(() => b.importJson('nope')).toThrow();
  });
});

describe('ListStore.useStorage', () => {
  it('reads from the new storage and notifies', () => {
    const store = fresh();
    store.create('old');
    const fn = vi.fn();
    store.subscribe(fn);
    const other = memory();
    store.useStorage(() => other);
    expect(store.all()).toEqual([]);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
