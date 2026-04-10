const path = require('path');
const webpack = require('webpack');

const sharedConfig = {
  mode: 'none', // Leave this to the package.json scripts to set
  resolve: {
    mainFields: ['module', 'main'],
    extensions: ['.ts', '.tsx', '.js', '.jsx']
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        use: [
          {
            loader: 'ts-loader'
          }
        ]
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  performance: {
    hints: false
  },
  devtool: 'nosources-source-map' 
};

// Config for Extension Backend Runtime
const extensionConfig = {
  ...sharedConfig,
  target: 'node',
  entry: {
    extension: './src/extension.ts'
  },
  output: {
    filename: 'extension.js',
    path: path.resolve(__dirname, 'dist'),
    libraryTarget: 'commonjs',
    devtoolModuleFilenameTemplate: '../../[resource-path]'
  },
  externals: {
    vscode: 'commonjs vscode'
  }
};

// Config for Webview UI Runtime
const webviewConfig = {
  ...sharedConfig,
  target: 'web',
  entry: {
    webview: './src/webview/index.tsx'
  },
  output: {
    filename: 'webview.js',
    path: path.resolve(__dirname, 'dist'),
    devtoolModuleFilenameTemplate: '../../[resource-path]'
  },
  plugins: [
    new webpack.DefinePlugin({
      'process.env.NODE_ENV': JSON.stringify('development')
    })
  ]
};

module.exports = [extensionConfig, webviewConfig];
