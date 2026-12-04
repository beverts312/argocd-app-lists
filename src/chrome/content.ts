import {store} from '../store';
import {settings} from '../settings';
import {startInjector} from '../inject';
import {chromeKV} from './storage';

(async () => {
  const kv = await chromeKV(() => store.notify());
  store.useStorage(() => kv);
  settings.forceEnabled();
  if (document.body) {
    startInjector();
  } else {
    document.addEventListener('DOMContentLoaded', startInjector);
  }
})();
