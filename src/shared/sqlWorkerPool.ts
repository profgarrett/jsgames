/*
	Runs student SQL in worker threads, with a time limit and a row limit.

	Server only. sql.js is synchronous, so a runaway query on the main thread (a
	recursive CTE with no stop, a cross join of every table) would freeze every
	request on the site. Each query here runs in src/shared/sqlWorker.js. If it is
	still running after SQL_TIMEOUT_MS, the worker is terminated and the student
	gets a message saying their query took too long. A new worker replaces it.

	Workers are reused between queries (booting sql.js costs tens of milliseconds),
	up to SQL_MAX_WORKERS at once. Further queries wait in a queue.

	Only the student's own SQL comes through here. Solutions come from our templates
	and still run in-process (queryFactory_getSolutionResults).
*/
import { Worker } from 'worker_threads';
import path from 'path';

export const SQL_TIMEOUT_MS = 3000;
export const SQL_MAX_ROWS = 5000;
const SQL_MAX_WORKERS = 2;

// Generous: a sql.js database for one exercise is tiny. This bounds the JS heap
// only; SQLite's own memory lives in WebAssembly memory, which the time and row
// limits keep in check.
const WORKER_HEAP_MB = 256;

const WORKER_FILE = path.join(__dirname, 'sqlWorker.js');

export type SqlExecResult =
	| { ok: true, results: Array<{ columns: string[], values: any[][] }> }
	| { ok: false, error: string, timed_out?: boolean, too_many_rows?: boolean };

type Job = {
	setup_sql: string,
	sql: string,
	resolve: (r: SqlExecResult) => void,
};

let next_id = 1;
const idle: Worker[] = [];
let busy_count = 0;
const queue: Job[] = [];

function new_worker(): Worker {
	const w = new Worker(WORKER_FILE, {
		resourceLimits: { maxOldGenerationSizeMb: WORKER_HEAP_MB },
	});
	// An idle worker must not keep the process (or a test run) alive.
	w.unref();
	return w;
}

function finish_job(): void {
	busy_count--;
	const job = queue.shift();
	if (job) start_job(job);
}

function start_job(job: Job): void {
	busy_count++;
	const worker = idle.pop() ?? new_worker();
	const id = next_id++;
	let done = false;

	const settle = (result: SqlExecResult, reuse_worker: boolean): void => {
		if (done) return;
		done = true;
		clearTimeout(timer);
		worker.off('message', on_message);
		worker.off('error', on_error);
		worker.off('exit', on_exit);

		if (reuse_worker) {
			idle.push(worker);
		} else {
			worker.terminate().catch(() => { /* already gone */ });
		}

		job.resolve(result);
		finish_job();
	};

	const on_message = (msg: any): void => {
		if (!msg || msg.id !== id) return;
		if (msg.ok) {
			settle({ ok: true, results: msg.results }, true);
		} else {
			settle({ ok: false, error: msg.error, too_many_rows: msg.too_many_rows === true }, true);
		}
	};

	// Out of memory, a crash inside sql.js, or the worker file missing.
	const on_error = (e: any): void => {
		settle({ ok: false, error: 'Your query could not be run (' + (e && e.message ? e.message : String(e)) + ').' }, false);
	};
	const on_exit = (): void => {
		settle({ ok: false, error: 'Your query could not be run (the SQL engine stopped).' }, false);
	};

	const timer = setTimeout(() => {
		settle({
			ok: false,
			timed_out: true,
			error: 'Your query took longer than ' + (SQL_TIMEOUT_MS / 1000) + ' seconds and was stopped. ' +
				'Check for a join without an ON condition, or a recursive query that never ends.',
		}, false);
	}, SQL_TIMEOUT_MS);

	worker.on('message', on_message);
	worker.on('error', on_error);
	worker.on('exit', on_exit);
	worker.postMessage({ id, setup_sql: job.setup_sql, sql: job.sql, max_rows: SQL_MAX_ROWS });
}

/**
	Build a fresh database from setup_sql, run sql, and return what db.exec() would
	have returned. Never rejects: every failure comes back as { ok: false, error }.
*/
export function run_sql_in_worker(setup_sql: string, sql: string): Promise<SqlExecResult> {
	return new Promise((resolve) => {
		const job: Job = { setup_sql, sql, resolve };
		if (busy_count < SQL_MAX_WORKERS) {
			start_job(job);
		} else {
			queue.push(job);
		}
	});
}
