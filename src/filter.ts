import {AppList, AppRef, appKey} from './store';

export const LIST_PARAM = 'appList';

const APP_PATH = /\/applications\/([^/?#]+)\/([^/?#]+)/;

/** Parses an application link like `/applications/argocd/guestbook`. */
export const appFromHref = (href: string | null): AppRef | null => {
  const m = href && APP_PATH.exec(href);
  return m ? {namespace: decodeURIComponent(m[1]), name: decodeURIComponent(m[2])} : null;
};

export const activeListId = (search: string): string | null => new URLSearchParams(search).get(LIST_PARAM);

/** Returns `search` with the list param set (or cleared when id is null), keeping Argo's own filters. */
export const withList = (search: string, id: string | null): string => {
  const params = new URLSearchParams(search);
  if (id) {
    params.set(LIST_PARAM, id);
  } else {
    params.delete(LIST_PARAM);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

export const isMember = (list: AppList, app: AppRef): boolean => list.apps.some(a => appKey(a) === appKey(app));

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Regex for Argo's regex search that matches exactly the apps in `list` by name. Argo also tests the
 * namespace against it, so an app literally named like the namespace (e.g. "argocd") would match
 * everything in that namespace. An empty list gets a pattern that matches nothing.
 */
export const namesRegex = (list: AppList): string => (list.apps.length ? `^(${list.apps.map(a => escapeRegex(a.name)).join('|')})$` : '(?!)');
