/*
	Which sql.js is installed, and where its files are.

	The single source of truth for the sql.js version: webpack (both configs), build.sh
	and app.ts all ask this file rather than hard-coding a number. Plain CommonJS so
	the webpack configs and build.sh can require/run it directly.

	sql.js's package.json "exports" does not export package.json itself, so the version
	is read off disk next to the resolved main file (node_modules/sql.js/dist/...).

	Run directly to print the version:  node src/server/sqljsInstalled.js
*/
const fs = require('fs');
const path = require('path');

function sqljsDistDir() {
	return path.dirname(require.resolve('sql.js'));
}

function sqljsVersion() {
	const pkg = path.join(sqljsDistDir(), '..', 'package.json');
	return JSON.parse(fs.readFileSync(pkg, 'utf8')).version;
}

module.exports = { sqljsDistDir, sqljsVersion };

if (require.main === module) {
	console.log(sqljsVersion());
}
