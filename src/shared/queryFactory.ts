/*
	queryFactory is used to generate SQL results
	This is a modification of queryFactory_client, which defines the basic prototypes
	That one returns a version of SQL that we can override the SQL result.

	We have two separate versions, so that we can run one on the client and one on the server.
	As of 6/5/23, only being run on the server, so isn't strictly needed.
*/

import initSqlJs from 'sql.js';
import { proto_queryFactory_getSolutionResults,
		 return_create_tables, return_insert_intos,
		 apply_default_sort_if_no_order_by_clause } from './queryFactory_client';
import { run_sql_in_worker } from './sqlWorkerPool';
//import { debug } from 'webpack';


/** 
 * Update the page with the results of the query.
 */
async function queryFactory_updateClientResults(page: { client_results_rows: any[], 
														client_feedback: any[], 
														client_results_titles: any[],
														updateCorrect: () => void },
												refresh_client_results_regardless_of_non_null_prior_results: boolean = true) {
	// Look to see if results are null.
	// This is automatically done by the IfPageSqlSchema.updateUserFields,
	// showing that the server should re-generated the results and check for correctness. 
	if(refresh_client_results_regardless_of_non_null_prior_results 
			|| page.client_results_rows === null 
			|| page.client_results_titles === null) {
		const results = await queryFactory_getClientResults(page);
		page.client_results_rows = results.rows;
		page.client_results_titles = results.titles;
		page.client_feedback = [];
		if(results.error !== null) page.client_feedback.push(results.error);
		page.updateCorrect();
	}
}


async function getInitSqlJs() {

	// If Window is defined, then we are in a browser.
	if(typeof window !== 'undefined') {
		// On the server.
		throw new Error('You can only call getInitSql from the server. Load queryFactory_client instead of queryFactory');
	} else {
		return await initSqlJs();
	}
}
/*
	Returns columns and rows for the solution

	Can only be run on the server side.
*/
async function queryFactory_getSolutionResults(json: any): Promise<{ rows: any[], titles: string[], error: string | null }> {
	const SQL = await getInitSqlJs()
	return await proto_queryFactory_getSolutionResults(json, SQL);
}


/*
	Returns columns and rows for the student's SQL (json.client_sql).

	Server only. The query runs in a worker thread with a time and row limit (see
	sqlWorkerPool.ts), so a runaway query cannot freeze the site. The post-processing
	below mirrors proto_queryFactory_getClientResults in queryFactory_client.ts, so
	students see the same results and messages as before; test/sqlWorker.test.cjs
	checks the two agree.
*/
async function queryFactory_getClientResults(json: any): Promise<{ rows: any[], titles: string[], error: string | null }> {

	// Don't run query if there isn't a client SQL statement.
	if(	typeof json.client_sql === 'undefined' ||
		json.client_sql === null ||
		json.client_sql.length < 2) 
			return { titles: [], rows: [], error: null };

	let setup_sql: string;
	try {
		setup_sql = return_create_tables(json) + ' ' + return_insert_intos(json);
	} catch (e: any) {
		return { titles: [], rows: [], error: 'Error ' + (e && e.message ? e.message : String(e)) };
	}

	const exec = await run_sql_in_worker(setup_sql, String(json.client_sql));

	if(!exec.ok) {
		// Time and row limits already read as full sentences; SQLite errors get the
		// same 'Error ' prefix they always had.
		const message = exec.timed_out || exec.too_many_rows ? exec.error : 'Error ' + exec.error;
		return { titles: [], rows: [], error: message };
	}

	const res = exec.results;

	// Look to see if we should re-order the results.
	// Can be an issue if the server v. client happens to choose a different sort order.
	if(json.client_sql.toLowerCase().indexOf('order by') === -1) {
		// The in-process version crashed reading res[0].values here and reported it
		// as 'No rows returned'. Keep that message.
		if(res.length === 0) return { titles: [], rows: [], error: 'No rows returned' };
		apply_default_sort_if_no_order_by_clause(res[0].values);
	}

	// Results can zero at this point, for example WHERE false 
	if(res.length !== 1) {
		return { titles: [], rows: [], error: 'No records returned'};	
	}

	return {
		titles: res[0].columns,
		rows: res[0].values,
		error: null,
	};
}

export { queryFactory_getSolutionResults, queryFactory_getClientResults, queryFactory_updateClientResults };