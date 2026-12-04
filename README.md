# argocd-app-lists

Argo CD UI extension for saving named lists of applications and filtering the Applications page to one.

- **Off by default.** Tick "Show lists on the Applications page" on the App Lists page (sidebar) to turn on the two injected pieces below; untick to remove them. The setting is per browser.
- **"+ List" button** on every app tile/row: tick the lists the app belongs to, or type a name and press Enter to create one.
- **Lists bar** (bottom of `/applications`): click a list to show only its apps, "All" to clear. The active list is mirrored in the URL as `?appList=<id>` and survives Argo's own filter changes.
- **App Lists page** (sidebar, `/app-lists`): rename, delete, remove members, export/import JSON. This page uses the official extension API, so it keeps working even if the injected UI breaks.

Lists are stored in the browser's `localStorage` (per user, per browser, not shared). Use export/import to move them.

## Build

```sh
npm install
npm test
npm run package   # dist/app-lists.tar.gz, layout resources/extension-app-lists.js
```

Install with the init container in `manifests/helm-values.yaml`.

## Caveats

Argo CD has no extension point inside the Applications page, so the lists bar and "+ List" buttons are injected into the DOM. All DOM assumptions are in `src/inject/selectors.ts`; if an Argo CD upgrade changes the markup, update that file. The bar is `position: fixed` on `document.body` so React re-renders don't remove it.

Filtering is done client-side by hiding non-member cards/rows, because Argo's native URL filters cannot express an arbitrary set of app names. With pagination or very large app counts, hidden entries only cover what is rendered.

Not yet verified against a live Argo CD: the selectors in `selectors.ts` are best guesses for 3.x and need checking in a real cluster (see the spike step in the plan).
