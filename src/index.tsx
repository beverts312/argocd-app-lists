import {ListsPage} from './pages/ListsPage';
import {startInjector} from './inject';

declare global {
  interface Window {
    extensionsAPI: {
      registerSystemLevelExtension(component: any, title: string, path: string, icon: string): void;
    };
  }
}

window.extensionsAPI.registerSystemLevelExtension(ListsPage, 'App Lists', '/app-lists', 'fa-list');

// Argo CD loads extension bundles after the app shell mounts, but be safe if body isn't ready.
if (document.body) {
  startInjector();
} else {
  document.addEventListener('DOMContentLoaded', startInjector);
}
