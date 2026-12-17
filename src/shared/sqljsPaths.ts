/*
	Where the browser loads sql.js from.

	Every sql.js version gets its own folder, /static/sqljs/<version>/, holding
	sql-wasm.js and sql-wasm.wasm. A new version is therefore a new URL, so a browser
	can never pair a cached sql-wasm.js from one version with a sql-wasm.wasm from
	another (they must match exactly; a mismatch breaks every SQL exercise). It also
	lets nginx cache the folder for a year (see the /static/sqljs/ block in
	dreamhost_config/nginx/books.profgarrett.com/settings.conf).

	Who fills the folder:
	  - production: build.sh copies the files from node_modules/sql.js/dist into
	    build/public/static/sqljs/<version>/
	  - development: app.ts serves the same URL straight from node_modules/sql.js/dist

	Which version: src/server/sqljsInstalled.js reads it from node_modules, and
	webpack bakes it into the bundle as __SQLJS_VERSION__. Nothing here is typed by hand.
	See "Updating sql.js" in README.md.

	Kept free of fs/path so the browser bundle can import it.
*/

export const SQLJS_URL_ROOT = '/static/sqljs';

// The two files the browser needs from node_modules/sql.js/dist.
export const SQLJS_FILES = [ 'sql-wasm.js', 'sql-wasm.wasm' ];

export function sqljsAssetUrl( version: string, file: string ): string {
	if( !/^\d+\.\d+\.\d+$/.test(version) ) throw new Error('Invalid sql.js version: ' + version);
	return `${SQLJS_URL_ROOT}/${version}/${file}`;
}
