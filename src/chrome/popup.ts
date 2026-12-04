import {ListStore} from '../store';
import {chromeKV} from './storage';

const SCRIPT_PREFIX = 'app-lists:';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const hostPattern = (url: string) => {
  const u = new URL(url);
  return /^https?:$/.test(u.protocol) ? {host: u.hostname, pattern: `${u.protocol}//${u.hostname}/*`} : null;
};

const isEnabled = async (id: string) => (await chrome.scripting.getRegisteredContentScripts({ids: [id]})).length > 0;

const renderSite = async (tab: chrome.tabs.Tab) => {
  const site = tab.url ? hostPattern(tab.url) : null;
  const btn = $<HTMLButtonElement>('toggle');
  if (!site || tab.id === undefined) {
    $('site').textContent = 'Open an Argo CD page to enable lists on it.';
    btn.hidden = true;
    return;
  }
  const id = SCRIPT_PREFIX + site.host;
  const on = await isEnabled(id);
  $('site').textContent = `${site.host}: ${on ? 'enabled' : 'disabled'}`;
  btn.textContent = on ? 'Disable on this site' : 'Enable on this site';
  btn.hidden = false;
  btn.onclick = async () => {
    if (on) {
      await chrome.scripting.unregisterContentScripts({ids: [id]});
      await chrome.permissions.remove({origins: [site.pattern]});
    } else if (await chrome.permissions.request({origins: [site.pattern]})) {
      await chrome.scripting.registerContentScripts([{id, matches: [site.pattern], js: ['content.js'], runAt: 'document_idle', persistAcrossSessions: true}]);
      await chrome.scripting.executeScript({target: {tabId: tab.id!}, files: ['content.js']});
    }
    renderSite(tab);
  };
};

const renderLists = (store: ListStore) => {
  const box = $('lists');
  box.textContent = '';
  const lists = store.all();
  if (!lists.length) {
    box.textContent = 'No lists yet. Use "+ List" on an app.';
  }
  lists.forEach(l => {
    const row = document.createElement('div');
    row.className = 'row';
    const name = document.createElement('span');
    name.textContent = `${l.name} (${l.apps.length})`;
    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.onclick = () => store.remove(l.id);
    row.append(name, del);
    box.appendChild(row);
  });
};

const init = async () => {
  const store = new ListStore(() => kv);
  const kv = await chromeKV(() => renderLists(store));
  store.subscribe(() => renderLists(store));
  renderLists(store);
};

chrome.tabs.query({active: true, currentWindow: true}).then(([tab]) => tab && renderSite(tab));
init();
