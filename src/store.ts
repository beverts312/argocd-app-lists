export interface AppRef {
  name: string;
  namespace: string;
}

export interface AppList {
  id: string;
  name: string;
  apps: AppRef[];
}

export const STORAGE_KEY = 'argocd-app-lists.v1';

export const appKey = (a: AppRef) => `${a.namespace}/${a.name}`;

type KV = Pick<Storage, 'getItem' | 'setItem'>;

const isAppRef = (a: any): a is AppRef => a && typeof a.name === 'string' && typeof a.namespace === 'string';

const sanitize = (raw: unknown): AppList[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((l: any) => l && typeof l.id === 'string' && typeof l.name === 'string' && Array.isArray(l.apps))
    .map((l: any) => ({id: l.id, name: l.name, apps: l.apps.filter(isAppRef)}));
};

export class ListStore {
  private listeners = new Set<() => void>();

  constructor(private storage: () => KV | null) {}

  /** Swaps the backing storage, e.g. chrome.storage in the browser extension. */
  useStorage(storage: () => KV | null) {
    this.storage = storage;
    this.notify();
  }

  all(): AppList[] {
    try {
      const raw = this.storage()?.getItem(STORAGE_KEY);
      return raw ? sanitize(JSON.parse(raw)) : [];
    } catch {
      return [];
    }
  }

  get(id: string): AppList | undefined {
    return this.all().find(l => l.id === id);
  }

  create(name: string, apps: AppRef[] = []): AppList {
    const list: AppList = {id: newId(), name: name.trim() || 'Untitled', apps};
    this.save([...this.all(), list]);
    return list;
  }

  rename(id: string, name: string) {
    this.update(id, l => ({...l, name: name.trim() || l.name}));
  }

  remove(id: string) {
    this.save(this.all().filter(l => l.id !== id));
  }

  addApp(id: string, app: AppRef) {
    this.update(id, l => (l.apps.some(a => appKey(a) === appKey(app)) ? l : {...l, apps: [...l.apps, app]}));
  }

  removeApp(id: string, app: AppRef) {
    this.update(id, l => ({...l, apps: l.apps.filter(a => appKey(a) !== appKey(app))}));
  }

  /** Replaces all lists with the parsed JSON; throws on malformed input. */
  importJson(json: string) {
    const parsed = JSON.parse(json);
    const lists = sanitize(parsed);
    if (!lists.length && !(Array.isArray(parsed) && parsed.length === 0)) {
      throw new Error('No valid lists found');
    }
    this.save(lists);
  }

  exportJson(): string {
    return JSON.stringify(this.all(), null, 2);
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Notify subscribers, e.g. after a `storage` event from another tab. */
  notify() {
    this.listeners.forEach(fn => fn());
  }

  private update(id: string, fn: (l: AppList) => AppList) {
    this.save(this.all().map(l => (l.id === id ? fn(l) : l)));
  }

  private save(lists: AppList[]) {
    try {
      this.storage()?.setItem(STORAGE_KEY, JSON.stringify(lists));
    } catch {
      // storage unavailable or full; changes are not persisted
    }
    this.notify();
  }
}

const newId = () => Math.random().toString(36).slice(2, 10);

const localStore = (): KV | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const store = new ListStore(localStore);

if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === STORAGE_KEY) {
      store.notify();
    }
  });
}
