// Student SQL runs in a worker thread with a time and row limit
// (src/shared/sqlWorkerPool.ts). These tests check that:
//   1. results and messages match the old in-process code (proto_queryFactory_getClientResults),
//   2. a query that never ends is stopped, and the main thread keeps running meanwhile,
//   3. a query returning too many rows is stopped,
//   4. the pool still works after a worker was terminated.

const { test, describe, before } = require('node:test');
const assert = require('node:assert');

const initSqlJs = require('sql.js');
const { proto_queryFactory_getClientResults } = require('../src/shared/queryFactory_client.ts');
const { queryFactory_getClientResults } = require('../src/shared/queryFactory.ts');
const { SQL_TIMEOUT_MS, SQL_MAX_ROWS } = require('../src/shared/sqlWorkerPool.ts');

const base = {
	t1_name: 'people',
	t1_titles: ['id', 'name', 'pay'],
	t1_formats: ['pk', 'text', '$'],
	t1_rows: [[1, 'Ann', 10.5], [2, 'Bob', 8], [3, 'Cy', 12]],
	t2_name: 'jobs',
	t2_titles: ['idjob', 'id', 'title'],
	t2_formats: ['pk', 'fk', 'text'],
	t2_rows: [[1, 1, 'Clerk'], [2, 3, 'Auditor']],
};

const page = (client_sql) => ({ ...base, client_sql });

let SQL;
before(async () => {
	SQL = await initSqlJs();
});

describe('student SQL in a worker thread', () => {
	const same_as_before = [
		['plain select (default sort applies)', 'SELECT name, pay FROM people'],
		['order by', 'SELECT name FROM people ORDER BY pay DESC'],
		['join', 'SELECT p.name, j.title FROM people p INNER JOIN jobs j ON p.id = j.id'],
		['no rows, no order by', 'SELECT * FROM people WHERE 1 = 0'],
		['no rows, with order by', 'SELECT * FROM people WHERE 1 = 0 ORDER BY id'],
		['syntax error', 'SELEC name FROM people'],
		['missing table', 'SELECT * FROM nope'],
		['missing column', 'SELECT salary FROM people'],
		['two statements', 'SELECT 1; SELECT 2'],
		['empty', ''],
		['null values', 'SELECT NULL AS x, name FROM people'],
	];

	for (const [label, sql] of same_as_before) {
		test(`matches the in-process result: ${label}`, async () => {
			const expected = await proto_queryFactory_getClientResults(page(sql), SQL);
			const actual = await queryFactory_getClientResults(page(sql));
			assert.deepStrictEqual(actual, expected);
		});
	}

	test('a query that never ends is stopped, and the main thread keeps running', async () => {
		let ticks = 0;
		const ticker = setInterval(() => { ticks++; }, 50);
		const started = Date.now();
		try {
			const r = await queryFactory_getClientResults(page(
				'WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c) SELECT count(*) FROM c'));
			const elapsed = Date.now() - started;

			assert.match(r.error, /took longer than/);
			assert.deepStrictEqual(r.rows, []);
			assert.ok(elapsed >= SQL_TIMEOUT_MS - 100, `stopped too early (${elapsed}ms)`);
			assert.ok(elapsed < SQL_TIMEOUT_MS + 3000, `took too long to stop (${elapsed}ms)`);
			// If the query had run on the main thread, the interval could not have fired.
			assert.ok(ticks >= 10, `main thread was blocked (only ${ticks} ticks)`);
		} finally {
			clearInterval(ticker);
		}
	});

	test('the next query still works after a worker was terminated', async () => {
		const r = await queryFactory_getClientResults(page('SELECT count(*) FROM people'));
		assert.strictEqual(r.error, null);
		assert.deepStrictEqual(r.rows, [[3]]);
	});

	test('a query returning too many rows is stopped', async () => {
		const r = await queryFactory_getClientResults(page(
			`WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < ${SQL_MAX_ROWS + 10}) SELECT x FROM c`));
		assert.match(r.error, /more than \d+ rows/);
		assert.deepStrictEqual(r.rows, []);
	});

	test('queries running at the same time all get their own answer', async () => {
		const sqls = [1, 2, 3, 4, 5, 6].map(n => `SELECT ${n} AS n`);
		const results = await Promise.all(sqls.map(s => queryFactory_getClientResults(page(s))));
		assert.deepStrictEqual(results.map(r => r.rows), [[[1]], [[2]], [[3]], [[4]], [[5]], [[6]]]);
	});
});
