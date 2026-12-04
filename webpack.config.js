const path = require('path');

const rules = [{test: /\.tsx?$/, loader: 'ts-loader', options: {transpileOnly: true}, exclude: /node_modules/}];
const resolve = {extensions: ['.ts', '.tsx', '.js']};

module.exports = [
  // Argo CD extension bundle.
  {
    entry: './src/index.tsx',
    output: {
      filename: 'extension-app-lists.js',
      path: path.resolve(__dirname, 'dist/resources'),
    },
    resolve,
    // Argo CD exposes these as globals on window; do not bundle our own copies.
    externals: {
      react: 'React',
      'react-dom': 'ReactDOM',
    },
    module: {rules},
  },
  // Chrome extension: content script and popup. No React, so nothing is external.
  {
    entry: {content: './src/chrome/content.ts', popup: './src/chrome/popup.ts'},
    output: {
      filename: '[name].js',
      path: path.resolve(__dirname, 'dist/chrome'),
    },
    resolve,
    module: {rules},
  },
];
