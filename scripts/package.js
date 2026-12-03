// Packs dist/resources/extension-app-lists.js into dist/app-lists.tar.gz, the layout
// argocd-extension-installer expects (resources/extension-*.js at the archive root).
const {execFileSync} = require('child_process');
const path = require('path');

const dist = path.resolve(__dirname, '..', 'dist');
execFileSync('tar', ['-czf', path.join(dist, 'app-lists.tar.gz'), '-C', dist, 'resources'], {stdio: 'inherit'});
console.log('wrote dist/app-lists.tar.gz');
