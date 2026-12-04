import {AppList, AppRef, store} from '../store';
import {settings} from '../settings';
import {activeListId, appFromHref, isMember, namesRegex, withList} from '../filter';
import {APP_ENTRY, APP_LINK, REGEX_TOGGLE, SEARCH_INPUT, isApplicationsListPath} from './selectors';

const BAR_ID = 'app-lists-bar';
const SESSION_KEY = 'argocd-app-lists.active';
const ENTRY_SELECTOR = APP_ENTRY.join(',');

let active: string | null = null;
let warned = false;
let applied = ''; // what we last pushed into Argo's search, so we only drive it on change
const REGEX_PREF_KEY = 'argocd-app-lists.regexWasOn';

const getSession = (): string | null => {
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};

const setActive = (id: string | null) => {
  active = id;
  try {
    id ? window.sessionStorage.setItem(SESSION_KEY, id) : window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // sessionStorage unavailable; the list still applies until reload
  }
  schedule();
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) {
    e.className = cls;
  }
  if (text) {
    e.textContent = text;
  }
  return e;
};

const CSS = `
#${BAR_ID}{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:1000;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:90vw;padding:8px 12px;background:#fff;border:1px solid #d6dbe0;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.2);font-size:13px}
#${BAR_ID} .al-label{color:#6d7f8b;font-weight:600}
.al-chip{border:1px solid #bcc5cc;background:#f4f6f8;border-radius:12px;padding:2px 10px;cursor:pointer;font-size:13px}
.al-chip.on{background:#44505f;color:#fff;border-color:#44505f}
.app-lists-btn{cursor:pointer;border:1px solid #bcc5cc;background:#fff;border-radius:3px;padding:0 6px;font-size:12px;margin-left:6px}
.app-lists-btn.al-float{position:absolute;top:6px;right:6px;margin:0;z-index:2}
.al-pop{position:fixed;z-index:1001;background:#fff;border:1px solid #bcc5cc;border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.25);padding:8px;min-width:200px;font-size:13px}
.al-pop label{display:block;padding:2px 0;cursor:pointer}
.al-pop input[type=text]{width:100%;box-sizing:border-box;margin-top:6px}
`;

const ensureStyle = () => {
  if (!document.getElementById('app-lists-style')) {
    const s = el('style');
    s.id = 'app-lists-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
};

const closePopover = () => document.querySelectorAll('.al-pop').forEach(p => p.remove());

const openPopover = (anchor: HTMLElement, app: AppRef) => {
  closePopover();
  const pop = el('div', 'al-pop');
  pop.addEventListener('click', e => e.stopPropagation());
  const render = () => {
    pop.textContent = '';
    const title = el('div', undefined, `Add ${app.name} to:`);
    title.style.fontWeight = '600';
    pop.appendChild(title);
    store.all().forEach(list => {
      const label = el('label');
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = isMember(list, app);
      cb.addEventListener('change', () => {
        cb.checked ? store.addApp(list.id, app) : store.removeApp(list.id, app);
      });
      label.append(cb, ` ${list.name}`);
      pop.appendChild(label);
    });
    const input = el('input');
    input.type = 'text';
    input.placeholder = 'New list name, then Enter';
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && input.value.trim()) {
        store.create(input.value, [app]);
        render();
      }
    });
    pop.appendChild(input);
  };
  render();
  const r = anchor.getBoundingClientRect();
  pop.style.top = `${Math.min(r.bottom + 4, window.innerHeight - 220)}px`;
  pop.style.left = `${Math.min(r.left, window.innerWidth - 240)}px`;
  document.body.appendChild(pop);
};

const entryOf = (link: Element): HTMLElement | null => link.closest<HTMLElement>(ENTRY_SELECTOR);

/** Adds the add-to-list button to each app entry. */
const processEntries = () => {
  const seen = new Set<HTMLElement>();
  document.querySelectorAll<HTMLAnchorElement>(APP_LINK).forEach(link => {
    const app = appFromHref(link.getAttribute('href'));
    const entry = app && entryOf(link);
    if (!app || !entry || seen.has(entry)) {
      return;
    }
    seen.add(entry);
    if (!entry.querySelector('.app-lists-btn')) {
      const btn = el('button', 'app-lists-btn', '+ List');
      btn.title = 'Add to list';
      btn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        openPopover(btn, app);
      });
      if (entry.tagName !== 'TR') {
        // Overlay on the card's corner instead of flowing below it.
        if (window.getComputedStyle(entry).position === 'static') {
          entry.style.position = 'relative';
          entry.dataset.alPositioned = '1';
        }
        btn.classList.add('al-float');
      }
      entry.appendChild(btn);
    }
  });
  if (!seen.size && !warned && document.querySelector(APP_LINK)) {
    warned = true;
    console.warn('[app-lists] app links found but no known card/row container; update selectors.ts');
  }
};

const renderBar = () => {
  let bar = document.getElementById(BAR_ID);
  if (!isApplicationsListPath(window.location.pathname)) {
    bar?.remove();
    return;
  }
  if (!bar) {
    bar = el('div');
    bar.id = BAR_ID;
    document.body.appendChild(bar);
  }
  const lists = store.all();
  const key = JSON.stringify([lists.map(l => [l.id, l.name, l.apps.length]), active]);
  if (bar.dataset.key === key) {
    return;
  }
  bar.dataset.key = key;
  bar.textContent = '';
  bar.appendChild(el('span', 'al-label', 'Lists:'));
  const all = el('button', `al-chip${active ? '' : ' on'}`, 'All');
  all.addEventListener('click', () => setActive(null));
  bar.appendChild(all);
  lists.forEach(l => {
    const chip = el('button', `al-chip${active === l.id ? ' on' : ''}`, `${l.name} (${l.apps.length})`);
    chip.addEventListener('click', () => setActive(l.id));
    bar!.appendChild(chip);
  });
  if (!lists.length) {
    bar.appendChild(el('span', undefined, 'none yet — use "+ List" on an app'));
  }
};

const syncUrl = () => {
  const inUrl = activeListId(window.location.search);
  if (inUrl !== active) {
    const search = withList(window.location.search, active);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${search}${window.location.hash}`);
  }
};

const getRegexWasOn = (): boolean | null => {
  try {
    const v = window.sessionStorage.getItem(REGEX_PREF_KEY);
    return v === null ? null : v === 'true';
  } catch {
    return null;
  }
};

const setRegexWasOn = (v: boolean | null) => {
  try {
    v === null ? window.sessionStorage.removeItem(REGEX_PREF_KEY) : window.sessionStorage.setItem(REGEX_PREF_KEY, String(v));
  } catch {
    // sessionStorage unavailable; the regex preference is just not restored afterwards
  }
};

/** Types into Argo's search box the way a user would, so its own onChange handlers run. */
const setSearch = (value: string) => {
  const input = document.querySelector<HTMLInputElement>(SEARCH_INPUT);
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (!input || !setter) {
    return;
  }
  setter.call(input, value);
  input.dispatchEvent(new Event('input', {bubbles: true}));
};

/**
 * Filters by driving Argo's own regex search rather than hiding cards: Argo only renders part of the
 * app list, so a member whose card isn't in the DOM could never be shown by hiding the others.
 * The user's regex-search preference is remembered and put back when the list is cleared.
 */
const applyFilter = (list: AppList | undefined) => {
  const toggle = document.querySelector<HTMLButtonElement>(REGEX_TOGGLE);
  if (!toggle || !document.querySelector(SEARCH_INPUT)) {
    return; // toolbar not mounted yet; retried on the next DOM change
  }
  const sig = list ? `${list.id}:${namesRegex(list)}` : '';
  if (sig === applied) {
    return;
  }
  const pressed = toggle.getAttribute('aria-pressed') === 'true';
  if (list) {
    if (getRegexWasOn() === null) {
      setRegexWasOn(pressed);
    }
    if (!pressed) {
      toggle.click();
    }
    setSearch(namesRegex(list));
  } else if (getRegexWasOn() !== null) {
    setSearch('');
    if (!getRegexWasOn() && pressed) {
      toggle.click();
    }
    setRegexWasOn(null);
  }
  applied = sig;
};

/** Removes everything the injector added. */
const teardown = () => {
  applyFilter(undefined);
  document.getElementById(BAR_ID)?.remove();
  document.getElementById('app-lists-style')?.remove();
  closePopover();
  document.querySelectorAll<HTMLElement>('.app-lists-btn').forEach(btn => {
    const entry = btn.closest<HTMLElement>(ENTRY_SELECTOR);
    if (entry) {
      entry.style.display = '';
      if (entry.dataset.alPositioned) {
        entry.style.position = '';
        delete entry.dataset.alPositioned;
      }
    }
    btn.remove();
  });
};

const run = () => {
  if (!settings.enabled()) {
    teardown();
    return;
  }
  const onList = isApplicationsListPath(window.location.pathname);
  if (onList) {
    // Argo rewrites the query string on its own filter changes; keep our list param in step.
    if (active && !store.get(active)) {
      active = null;
    }
    ensureStyle();
    processEntries();
    applyFilter(active ? store.get(active) : undefined);
    syncUrl();
  } else {
    applied = ''; // Argo's search is remounted when we come back, so reapply then
  }
  renderBar();
};

let pending = false;
const schedule = () => {
  if (!pending) {
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      try {
        run();
      } catch (e) {
        console.warn('[app-lists] injection failed', e);
      }
    });
  }
};

export const startInjector = () => {
  // The Argo extension and the browser extension can both be installed; the first one wins.
  // A DOM marker is used because the two run in different JS worlds.
  const root = document.documentElement;
  if (root.dataset.appListsStarted) {
    return;
  }
  root.dataset.appListsStarted = '1';
  const fromUrl = activeListId(window.location.search);
  active = fromUrl || getSession();
  new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});
  window.addEventListener('popstate', schedule);
  document.addEventListener('click', e => {
    if (!(e.target as HTMLElement).closest?.('.al-pop, .app-lists-btn')) {
      closePopover();
    }
  });
  store.subscribe(schedule);
  settings.subscribe(schedule);
  schedule();
};
