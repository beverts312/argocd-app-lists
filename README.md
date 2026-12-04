# argocd-app-lists

Argo CD UI extension for saving named lists of applications and filtering the Applications page to one.

- **Off by default.** Tick "Show lists on the Applications page" on the App Lists page (sidebar) to turn on the two injected pieces below; untick to remove them. The setting is per browser.
- **"+ List" button** on every app tile/row: tick the lists the app belongs to, or type a name and press Enter to create one.
- **Lists bar** (bottom of `/applications`): click a list to show only its apps, "All" to clear. The active list is mirrored in the URL as `?appList=<id>` and survives Argo's own filter changes.
- **App Lists page** (sidebar, `/app-lists`): rename, delete, remove members, export/import JSON. This page uses the official extension API, so it keeps working even if the injected UI breaks.

Lists are stored in the browser's `localStorage` (per user, per browser, not shared). Use export/import to move them.

## Two ways to run it

The same injected UI ships as an Argo CD extension and as a Chrome extension. Pick one; if both are installed, whichever loads first runs and the other does nothing.

- **Argo CD extension** (everyone on the instance, installed by an admin): see Build below. Lists live in `localStorage` and the injected UI is toggled on the App Lists page.
- **Chrome extension** (per person, no cluster change): load `dist/chrome` unpacked (chrome://extensions, Developer mode) or the `app-lists-chrome.zip` release asset. Open your Argo CD, click the extension icon and choose "Enable on this site"; Chrome asks for access to that host only. Lists live in `chrome.storage.local` (not shared with the Argo extension's lists) and the popup can delete them. There is no rename/export/import page in this build.

## Build

```sh
npm install
npm test
npm run package   # dist/app-lists.tar.gz (Argo) and dist/app-lists-chrome.zip (Chrome, unpacked in dist/chrome)
```

Install with the init container in `manifests/helm-values.yaml`.

## Caveats

Argo CD has no extension point inside the Applications page, so the lists bar and "+ List" buttons are injected into the DOM. All DOM assumptions are in `src/inject/selectors.ts`; if an Argo CD upgrade changes the markup, update that file. The bar is `position: fixed` on `document.body` so React re-renders don't remove it.

Filtering drives Argo's own regex search: picking a list turns regex search on and sets the search to `^(app1|app2|...)$`, so Argo filters every app (it only renders part of the list, so hiding cards could not work). Your regex-search preference is restored when you pick "All". While a list is active it owns the search box. An app named exactly like its namespace (e.g. `argocd`) would also match every app in that namespace, because Argo tests the namespace against the pattern too.

Not yet verified against a live Argo CD: the selectors in `selectors.ts` are best guesses for 3.x and need checking in a real cluster (see the spike step in the plan).
