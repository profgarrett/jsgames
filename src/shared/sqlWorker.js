/* eslint-disable @typescript-eslint/no-require-imports -- plain CommonJS on purpose, see below */
/*
	Worker thread that runs one student SQL query at a time in sql.js.

	Why a worker: sql.js runs SQLite synchronously. On the main thread, a query that
	never finishes (eg `WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM c)
	SELECT count(*) FROM c`) blocks Node's event loop and the whole site stops
	answering. Here, src/shared/sqlWorkerPool.ts can terminate this thread when a
	query runs too long, and the main thread never notices.

	Plain CommonJS with no async/await or for...of, so Babel's IE-era preset-env
	output stays simple and the file also runs untranspiled (tests, tsx in dev).

	Message in:  { id, setup_sql, sql, max_rows }
	Message out: { id, ok: true, results: [{ columns, values }] }
	         or: { id, ok: false, error: string, too_many_rows?: true }

	`results` matches sql.js's db.exec(): one entry per statement that returned at
	least one row. The caller keeps the old post-processing (sorting, messages).
*/
const { parentPort } = require('worker_threads');
const initSqlJs = require('sql.js');

// Boot sql.js once per worker. A worker is reused for many queries until it is
// terminated for running too long.
const sql_ready = initSqlJs();

function run(SQL, msg) {
	const db = new SQL.Database();
	try {
		db.exec(msg.setup_sql);

		const results = [];
		let total_rows = 0;
		const it = db.iterateStatements(msg.sql);

		try {
			let next = it.next();
			while (!next.done) {
				const stmt = next.value;
				let current = null;
				try {
					while (stmt.step()) {
						if (current === null) {
							current = { columns: stmt.getColumnNames(), values: [] };
							results.push(current);
						}
						current.values.push(stmt.get());
						total_rows++;
						if (total_rows > msg.max_rows) {
							const e = new Error('Your query returned more than ' + msg.max_rows +
								' rows, so it was stopped. Check your joins and WHERE clause.');
							e.too_many_rows = true;
							throw e;
						}
					}
				} finally {
					stmt.free();
				}
				next = it.next();
			}
		} finally {
			// Releases the iterator if we left the loop early on an error.
			if (typeof it.return === 'function') it.return();
		}

		return { id: msg.id, ok: true, results: results };
	} finally {
		db.close();
	}
}

parentPort.on('message', function (msg) {
	sql_ready.then(function (SQL) {
		let reply;
		try {
			reply = run(SQL, msg);
		} catch (e) {
			reply = {
				id: msg.id,
				ok: false,
				error: (e && typeof e.message === 'string') ? e.message : String(e),
			};
			if (e && e.too_many_rows) reply.too_many_rows = true;
		}
		parentPort.postMessage(reply);
	}, function (e) {
		parentPort.postMessage({ id: msg.id, ok: false, error: 'sql.js failed to start: ' + String(e) });
	});
});
