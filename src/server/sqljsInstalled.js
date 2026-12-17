/* eslint-disable @typescript-eslint/no-require-imports -- plain CommonJS on purpose, see below */
/*
	Which sql.js is installed.

	sql.js runs only on the server: every SQL exercise is built and checked by
	src/shared/queryFactory.ts. This file answers "which version is that, really?"
	from node_modules, so /api/version (and therefore deploy.sh's printout) and the
	tests in test/sqljs.test.cjs report what is actually loaded, not what package.json
	asks for. Plain CommonJS so it can also be run directly:

		node src/server/sqljsInstalled.js      # prints e.g. 1.17.0

	sql.js's package.json "exports" does not export package.json itself, so the version
	is read off disk next to the resolved main file (node_modules/sql.js/dist/...).

	See "Updating sql.js" in README.md.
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
