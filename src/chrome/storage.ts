export type KV = {getItem(k: string): string | null; setItem(k: string, v: string): void};

/**
 * chrome.storage is async but ListStore/Settings are sync, so keep an in-memory copy that is
 * loaded up front, written through on change, and refreshed when another tab or the popup writes.
 * storage.local is used rather than sync: sync caps each item at 8 KB, which large lists would exceed.
 */
export const chromeKV = async (onExternalChange: () => void): Promise<KV> => {
  const cache: Record<string, string> = await chrome.storage.local.get(null);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') {
      return;
    }
    Object.entries(changes).forEach(([k, c]) => {
      if (c.newValue === undefined) {
        delete cache[k];
      } else {
        cache[k] = String(c.newValue);
      }
    });
    onExternalChange();
  });
  return {
    getItem: k => (k in cache ? cache[k] : null),
    setItem: (k, v) => {
      cache[k] = v;
      chrome.storage.local.set({[k]: v});
    },
  };
};
