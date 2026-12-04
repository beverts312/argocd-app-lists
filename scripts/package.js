// Argo CD: packs dist/resources/extension-app-lists.js into dist/app-lists.tar.gz, the layout
// argocd-extension-installer expects (resources/extension-*.js at the archive root).
// Chrome: completes dist/chrome (manifest + popup.html) and zips it to dist/app-lists-chrome.zip.
const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
execFileSync('tar', ['-czf', path.join(dist, 'app-lists.tar.gz'), '-C', dist, 'resources'], {stdio: 'inherit'});
console.log('wrote dist/app-lists.tar.gz');

const {version, description} = require(path.join(root, 'package.json'));
const chromeDir = path.join(dist, 'chrome');
const manifest = {
  manifest_version: 3,
  name: 'Argo CD App Lists',
  version,
  description,
  permissions: ['storage', 'scripting', 'activeTab'],
  // Granted per Argo CD host from the popup; nothing is requested at install time.
  optional_host_permissions: ['http://*/*', 'https://*/*'],
  action: {default_popup: 'popup.html'},
};
fs.writeFileSync(path.join(chromeDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
fs.copyFileSync(path.join(root, 'src', 'chrome', 'popup.html'), path.join(chromeDir, 'popup.html'));
const zip = path.join(dist, 'app-lists-chrome.zip');
fs.rmSync(zip, {force: true});
execFileSync('zip', ['-qr', zip, '.'], {cwd: chromeDir, stdio: 'inherit'});
console.log('wrote dist/app-lists-chrome.zip');
