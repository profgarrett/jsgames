const HTMLWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack');

// Installed sql.js version, baked into the bundle (see src/shared/sqljsPaths.ts).
const { sqljsVersion } = require('./src/server/sqljsInstalled.js');

const HTMLWebpackPluginConfig = new HTMLWebpackPlugin({
	template: __dirname + '/src/app/index.html',
	filename: 'index.html',
	inject: 'body',

});
module.exports = {
	
	mode: 'development',
	entry: [__dirname + '/src/app/index.jsx'],
	output: {
		filename: 'packedjs.js',
		publicPath: '/',
		path: __dirname + '/build/public'
	},
	plugins: [
		HTMLWebpackPluginConfig,
		new webpack.DefinePlugin({
			'__SQLJS_VERSION__': JSON.stringify(sqljsVersion())
		})
	],
	devtool: 'source-map',
	devServer: {
		port: 8080,
		proxy: [
			{
				context: ['/api'],
				target: 'http://localhost:9000/',
				secure: false
			},
			{
				context: ['/static'],
				target: 'http://localhost:9000/',
				secure: false
			},
		],
		historyApiFallback: true
	},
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
	}
};