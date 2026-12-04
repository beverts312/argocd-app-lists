// Every Argo CD DOM assumption lives here so upgrades only need edits in one file.

/** Links that identify an application card (tiles/summary) or row (table). */
export const APP_LINK = 'a[href*="/applications/"]';

/** Closest ancestor of an app link that represents the whole card/row, tried in order. */
export const APP_ENTRY = ['.applications-list__entry', '.argo-table-list__row', 'tr', '.applications-tiles__item'];

/** Only the list page itself, not an individual app view. */
export const isApplicationsListPath = (pathname: string) => /\/applications\/?$/.test(pathname);

/** Argo's regex-search toggle button (aria-pressed reflects the stored preference). */
export const REGEX_TOGGLE = 'button[aria-label="Toggle regex search"]';

/** The Applications page search box. */
export const SEARCH_INPUT = '.search-bar__input input';
