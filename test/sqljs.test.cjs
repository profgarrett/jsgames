// Tests that guard sql.js upgrades. See "Updating sql.js" in README.md.
//
// sql.js runs every SQL exercise on the server (src/shared/queryFactory.ts): it builds
// the tables, runs the solution, and runs what the student typed. An upgrade brings a
// new SQLite, which can change results, row order, number formatting or error text
// without anything crashing. These tests make that visible before a deploy:
//
//   1. The version is pinned exactly, and node_modules matches the pin.
//   2. sql.js boots in Node and still supports what queryFactory relies on (STRICT).
//   3. Every SQL question in src/server/kcs/ runs, and its results match the snapshot
//      in test/fixtures/sqljs_solutions.json.
//   4. The errors students see for common mistakes still read sensibly.
//
// After an upgrade changes results ON PURPOSE (you have looked at the diff and the new
// output is right), refresh the snapshot with:
//   UPDATE_SQLJS_SNAPSHOT=1 npm test -- --test-name-pattern="sql.js"
// and review `git diff test/fixtures/sqljs_solutions.json` before committing.

const { test, describe, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const initSqlJs = require('sql.js');
const seedrandom = require('seedrandom');
const { sqljsVersion } = require('../src/server/sqljsInstalled.js');
const {
	proto_queryFactory_getSolutionResults,
	proto_queryFactory_getClientResults,
} = require('../src/shared/queryFactory_client.ts');
const { get_compiled_template_values } = require('../src/shared/template.ts');

const SNAPSHOT = path.join(__dirname, 'fixtures', 'sqljs_solutions.json');
const KCS_DIR = path.join(__dirname, '..', 'src', 'server', 'kcs');

let SQL;
before(async () => {
	SQL = await initSqlJs();
});

// Every IfPageSqlSchema page with a solution, from every kc_sql_*.ts module, in a
// fixed order (file name, export name, position) so the snapshot is stable.
function collect_sql_pages() {
	const pages = [];
	const files = fs.readdirSync(KCS_DIR).filter(f => /^kc_sql_.*\.ts$/.test(f)).sort();

	const walk = (value, where) => {
		if (Array.isArray(value)) {
			value.forEach((v, i) => walk(v, `${where}[${i}]`));
		} else if (value && typeof value === 'object') {
			if (value.type === 'IfPageSqlSchema' && typeof value.solution_sql === 'string') {
				pages.push({ where, page: value });
				return;
			}
			for (const key of Object.keys(value).sort()) walk(value[key], `${where}.${key}`);
		}
	};

	for (const file of files) {
		const mod = require(path.join(KCS_DIR, file));
		for (const name of Object.keys(mod).sort()) walk(mod[name], `${file}:${name}`);
	}
	return pages;
}

// Run one page's solution exactly as IfLevelSchemaFactory does. randOf() and friends
// use Math.random, so seed it from the page's own location right before compiling its
// template values: the picks are then the same on every run, and adding or moving one
// question never changes another's. (Seeding once for the whole walk was not stable:
// the first run after an edit also spends random numbers compiling the .ts files.)
async function run_solution(where, page) {
	const json = { ...page };
	seedrandom(where, { global: true });
	json.template_values = get_compiled_template_values(json, { type: 'IfLevelSchema', _id: '999' });
	return await proto_queryFactory_getSolutionResults(json, SQL);
}

describe('sql.js version', () => {
	test('package.json pins sql.js to an exact version', () => {
		const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
		const pin = pkg.dependencies['sql.js'];
		assert.match(pin, /^\d+\.\d+\.\d+$/,
			`sql.js is "${pin}" in package.json. Pin it exactly (no ^ or ~) so npm update can't change it.`);
	});

	test('node_modules has the pinned version', () => {
		const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
		assert.strictEqual(sqljsVersion(), pkg.dependencies['sql.js'],
			'node_modules/sql.js does not match package.json. Run npm install (or npm ci).');
	});
});

describe('sql.js engine', () => {
	test('boots in Node and runs a query', () => {
		const db = new SQL.Database();
		try {
			assert.deepStrictEqual(db.exec('SELECT 1 + 1 AS two')[0].values, [[2]]);
		} finally {
			db.close();
		}
	});

	test('supports STRICT tables, which queryFactory uses for every exercise', () => {
		const db = new SQL.Database();
		try {
			db.exec('CREATE TABLE t ("n" INT) STRICT;');
			assert.throws(() => db.exec(`INSERT INTO t ("n") VALUES ('not a number');`));
		} finally {
			db.close();
		}
	});
});

describe('sql.js runs every SQL question', () => {
	test('all kc_sql_* solutions run and match the snapshot', async () => {
		// Load every module first, so nothing compiles between seeding and picking.
		const pages = collect_sql_pages();
		const real_random = Math.random;

		const results = {};
		try {
			assert.ok(pages.length > 50, `found only ${pages.length} SQL pages; the walk in this test may be broken`);

			for (const { where, page } of pages) {
				let r;
				try {
					r = await run_solution(where, page);
				} catch (e) {
					assert.fail(`${where}: ${e.message}`);
				}
				assert.ok(r.titles.length > 0, `${where}: no columns returned`);
				results[where] = { sql: page.solution_sql, titles: r.titles, rows: r.rows };
			}
		} finally {
			Math.random = real_random;
		}

		if (process.env.UPDATE_SQLJS_SNAPSHOT || !fs.existsSync(SNAPSHOT)) {
			fs.writeFileSync(SNAPSHOT, JSON.stringify({ sqljs_version: sqljsVersion(), results }, null, '\t') + '\n');
			return;
		}

		const saved = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
		for (const where of Object.keys(results)) {
			assert.ok(where in saved.results,
				`${where} is new. Refresh the snapshot (see the top of this file).`);
			assert.deepStrictEqual(results[where], saved.results[where],
				`${where} gives different results on sql.js ${sqljsVersion()} than on ${saved.sqljs_version}.`);
		}
		for (const where of Object.keys(saved.results)) {
			assert.ok(where in results, `${where} is in the snapshot but no longer exists. Refresh the snapshot.`);
		}
	});
});

describe('errors students see', () => {
	const json = {
		t1_name: 'animals',
		t1_titles: ['Name', 'Price'],
		t1_formats: ['text', '$'],
		t1_rows: [['Bob', 12.5], ['Mary', 3]],
	};

	test('a correct query returns rows', async () => {
		const r = await proto_queryFactory_getClientResults({ ...json, client_sql: 'SELECT Name FROM animals ORDER BY Price' }, SQL);
		assert.strictEqual(r.error, null);
		assert.deepStrictEqual(r.rows, [['Mary'], ['Bob']]);
	});

	test('a misspelled column names the column', async () => {
		const r = await proto_queryFactory_getClientResults({ ...json, client_sql: 'SELECT Nmae FROM animals' }, SQL);
		assert.match(r.error, /no such column: Nmae/);
	});

	test('a misspelled table names the table', async () => {
		const r = await proto_queryFactory_getClientResults({ ...json, client_sql: 'SELECT * FROM animal' }, SQL);
		assert.match(r.error, /no such table: animal/);
	});

	test('a syntax error says so', async () => {
		const r = await proto_queryFactory_getClientResults({ ...json, client_sql: 'SELEC * FROM animals' }, SQL);
		assert.match(r.error, /syntax error/);
	});
});
