const HTMLWebpackPlugin = require('html-webpack-plugin');

// Babel 8 decides between development and production JSX from Babel's environment,
// which defaults to "development" when neither BABEL_ENV nor NODE_ENV is set (webpack's
// mode does not set them for babel-loader). A production bundle built that way calls
// jsxDEV from react/jsx-dev-runtime, which production React leaves undefined, and the
// page dies on first render: "(0 , ...jsxDEV) is not a function". Pin it here.
process.env.BABEL_ENV = 'production';
const webpack = require('webpack');

const TerserPlugin = require('terser-webpack-plugin');

// BugSnag's browser key, from the same file build.sh ships as the server's secret.js.
// Missing file or key = no browser error reporting (see src/app/bugsnag.ts).
const BUGSNAG_REACT_API_KEY = (() => {
	try {
		return require('./secret.distribution.js').BUGSNAG_REACT_API_KEY || '';
	} catch {
		return '';
	}
})();

// Local build timestamp, YYYYMMDD-HHMMSS. Embedded in the bundle filename so a
// deployed build can be dated at a glance without opening meta.json.
const BUILD_DT = (() => {
	const d = new Date();
	const p = n => String(n).padStart(2, '0');
	return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
})();

module.exports = {
	mode: 'production',
	entry: [ __dirname + '/src/app/index.jsx'],
	resolve: {
		extensions: ['.js', '.jsx', '.ts', '.tsx' ],
	},
	performance: {
		hints: 'warning', // or 'error' if you want to fail the build
		maxAssetSize: 10000000, // Bytes allowed for a single asset (10MB)
		maxEntrypointSize: 10000000 // Bytes allowed for an entry point (10MB)
	},
	module: {
		rules: [
			{
				test: /\.css$/i,
				use: ['style-loader', 'css-loader']
			},
			{
				test: /\.wasm$/,
				type: 'javascript/auto',
			},
			{
				test: /\.?jsx$/,
				exclude: /node_modules/,
				use: {
					loader: 'babel-loader'
				}
			},
			{
				test: /\.?js$/,
				exclude: /node_modules/,
				use: {
					loader: 'babel-loader'
				}
			},
			{
				test: /\.?ts$/,
				exclude: /node_modules/,
				use: {
					loader: 'babel-loader'
				}
			},
			{
				test: /\.?tsx$/,
				exclude: /node_modules/,
				use: {
					loader: 'babel-loader'
				}
			},
		]
	},
	plugins: [
		new HTMLWebpackPlugin({
			template: __dirname + '/src/app/index.html',
			filename: 'index.html',
			inject: 'body'
		}),
		
		new webpack.DefinePlugin({
			'process.env.NODE_ENV': JSON.stringify('production'),
			'__BUGSNAG_REACT_API_KEY__': JSON.stringify(BUGSNAG_REACT_API_KEY),
			'__BUILD_DT__': JSON.stringify(BUILD_DT)
		})
	],
	
	optimization: {
		minimize: true,
		minimizer: [new TerserPlugin({
			parallel: true,
			terserOptions: {
				format: { comments: false }
			},
			extractComments: false
		})]
	},

	output: {
		filename: `[name].${BUILD_DT}.[chunkhash].js`,
		sourceMapFilename: `[name].${BUILD_DT}.[chunkhash].js.map`,
		publicPath: '/',
		path:   __dirname + '/build/public',
		clean: true // wipe out old build files before each build
	},
	devtool: 'source-map',

	devServer: {
		port: 8080,
		proxy: {
			'/api': {
				target: 'http://localhost:9000/',
				secure: false
			}
		},
		historyApiFallback: true
	}

};
