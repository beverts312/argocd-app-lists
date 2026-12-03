const path = require('path');

module.exports = {
  entry: './src/index.tsx',
  output: {
    filename: 'extension-app-lists.js',
    path: path.resolve(__dirname, 'dist/resources'),
  },
  resolve: {extensions: ['.ts', '.tsx', '.js']},
  // Argo CD exposes these as globals on window; do not bundle our own copies.
  externals: {
    react: 'React',
    'react-dom': 'ReactDOM',
  },
  module: {
    rules: [{test: /\.tsx?$/, loader: 'ts-loader', options: {transpileOnly: true}, exclude: /node_modules/}],
  },
};
