export const ENABLED_KEY = 'argocd-app-lists.enabled';

type KV = Pick<Storage, 'getItem' | 'setItem'>;

/** Whether the injected Applications page UI is on. Off unless explicitly enabled. */
export class Settings {
  private listeners = new Set<() => void>();
  private forced = false;

  constructor(private storage: () => KV | null) {}

  /** Always report enabled; used by the browser extension, where enabling a site is the opt-in. */
  forceEnabled() {
    this.forced = true;
    this.notify();
  }

  enabled(): boolean {
    if (this.forced) {
      return true;
    }
    try {
      return this.storage()?.getItem(ENABLED_KEY) === 'true';
    } catch {
      return false;
    }
  }

  setEnabled(on: boolean) {
    try {
      this.storage()?.setItem(ENABLED_KEY, String(on));
    } catch {
      // storage unavailable; the setting is not persisted
    }
    this.notify();
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Notify subscribers, e.g. after a `storage` event from another tab. */
  notify() {
    this.listeners.forEach(fn => fn());
  }
}

const localStore = (): KV | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const settings = new Settings(localStore);

if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === ENABLED_KEY) {
      settings.notify();
    }
  });
}
