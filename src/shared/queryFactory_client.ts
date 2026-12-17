/*
	queryFactory is used to generate SQL results
	Takes in a page and a query, and returns the results 
*/

//import { SqlJsStatic } from "sql.js";

//import initSqlJs from "sql.js";
//import initSqlJs from 'sql.js';
import { fill_template } from "./template";
import { sqljsAssetUrl } from './sqljsPaths';

function quote_string(s_or_i: string | number | null): string {
	if(s_or_i == null) return 'NULL';
	if(typeof s_or_i === 'string' ) return '"' + s_or_i + '"';
	return ''+s_or_i;
}


// Apply a default sort to an array of rows, going in order by field position.
// update in place
function apply_default_sort_if_no_order_by_clause(rows: any[]): void {
	// Take in two arrays, each representing a separate row
	// Figure out which should go first by examining in field order, first to last. 
	const sortBy = (a: any[], b: any[]) => {
		if(a.length !== b.length) throw new Error('queryFactory:apply_default_sort_if_no_order_by_clause, rows should have identical length');

		// For each field, start with field 0, and go up. If we find a difference, then return sort order.
		for(let i=0; i < a.length; i++) {
			if(a[i] < b[i]) return -1;
			if(a[i] > b[i]) return 1;
		}

		// Gone through and all fields are identical. Return 0, as it doesn't actually matter which order
		// they are sorted (since they are identical)
		return 0;
	};

	// Update passed rows variable. 
	rows.sort(sortBy);
}

/**
 * Return a single table as a string.
 * 
 * @param name 
 * @param titles 
 * @param formats 
 */
function _return_create_table(name: string, titles: string[], formats: string[]): string {
	const lines: string[] = [];

	// Sanity check.
	if(typeof titles == 'undefined' || typeof name == 'undefined' || typeof formats == 'undefined') {
		console.log([name, titles, formats]);
		throw new Error('Problem setting up table for Sql, return_create_table is quitting');
	}
	if(titles.length !== formats.length) {
		console.log(titles, formats);
		throw new Error('queryFactory_clients: return create table has different titles v. formats');
	}

	lines.push('CREATE TABLE "' + name + '" (' );

	// Add each column, fixing type.	
	for(let i = 0; i < titles.length; i++) {
		if(formats[i] === 'text') {
			lines.push( '"'+titles[i] + '" TEXT' + (i<titles.length-1 ? ', ' : '') )
		} else if(formats[i] === '0' || formats[i] === 'pk' || formats[i] === 'fk' ) {
			lines.push( '"'+titles[i] + '" INT' + (i<titles.length-1 ? ', ' : '') )
		} else if(formats[i] === '$') {
			lines.push( '"'+titles[i] + '" REAL' + (i<titles.length-1 ? ', ' : '') )
		} else {
			throw new Error('queryFactory_clients: invalid type of '+formats[i] + ' for ' + name);
		}
	}

	// Make sure that we don't accept bad data for each table, which is SQLite default
	lines.push(  ') STRICT; ');

	return lines.join(" ");
}

// Get the SQL text to create tables t1-tn
// Note that we can have any of the t1 to t3 options.
function return_create_tables(json: any): string {
		const lines: string[] = [];

		if(typeof json.t1_name !== 'undefined' && json.t1_name !== null && json.t1_name.length > 0) {
			lines.push(_return_create_table(json.t1_name, json.t1_titles, json.t1_formats));
		}

		if(typeof json.t2_name !== 'undefined' && json.t2_name !== null && json.t2_name.length > 0) {
			lines.push(_return_create_table(json.t2_name, json.t2_titles, json.t2_formats));
		}
		if(typeof json.t3_name !== 'undefined' && json.t3_name !== null && json.t3_name.length > 0) {
			lines.push(_return_create_table(json.t3_name, json.t3_titles, json.t3_formats));
		}

		// Done!
		return lines.join(' ');
	}

	// Insert items into each row.
function return_insert_intos(json: any): string {
		const lines: string[] = [];

		// T1
		if(typeof json.t1_rows !== 'undefined') {
			for (let i = 0; i < json.t1_rows.length; i++) {
				lines.push('INSERT INTO "' + json.t1_name + '" ' );
				lines.push(' ("'+ json.t1_titles.join('", "') + '") ');
				lines.push(' VALUES (');

				// Add quoted values
				lines.push(
					json.t1_rows[i].map( quote_string ).join(', ')
				);

				lines.push(');');
			}
		}

		// T2
		if(typeof json.t2_rows !== 'undefined') {
			for (let i = 0; i < json.t2_rows.length; i++) {
				lines.push('INSERT INTO "' + json.t2_name + '" ' );
				lines.push(' ("'+ json.t2_titles.join('", "') + '") ');
				lines.push(' VALUES (');

				// Add quoted values
				lines.push(
					json.t2_rows[i].map( quote_string ).join(', ')
				);

				lines.push(');');
			}
		}


		// T3
		if(typeof json.t3_rows !== 'undefined') {
			for (let i = 0; i < json.t3_rows.length; i++) {
				lines.push('INSERT INTO "' + json.t3_name + '" ' );
				lines.push(' ("'+ json.t3_titles.join('", "') + '") ');
				lines.push(' VALUES (');

				// Add quoted values
				lines.push(
					json.t3_rows[i].map( quote_string ).join(', ')
				);

				lines.push(');');
			}
		}

		return lines.join(' ');
	}




// sql-wasm.js defines window.initSqlJs when it loads.
declare global {
	interface Window { initSqlJs?: any; }
}

// Baked in by webpack's DefinePlugin from node_modules/sql.js (src/server/sqljsInstalled.js).
declare const __SQLJS_VERSION__: string;

/*
	Load sql-wasm.js on first use, from its versioned folder (see src/shared/sqljsPaths.ts).

	It used to be a <script> tag in index.html under a fixed name, /static/sql-wasm.js,
	which had two problems: every page paid for it, and after an sql.js upgrade a
	browser could pair a cached old sql-wasm.js with the new sql-wasm.wasm.
*/
let sqljsScriptPromise: Promise<void> | null = null;

function loadSqljsScript( version: string ): Promise<void> {
	if( typeof window.initSqlJs === 'function' ) return Promise.resolve();

	if( sqljsScriptPromise === null ) {
		sqljsScriptPromise = new Promise<void>( (resolve, reject) => {
			const script = document.createElement('script');
			script.src = sqljsAssetUrl(version, 'sql-wasm.js');
			script.async = true;
			script.onload = () => resolve();
			script.onerror = () => {
				sqljsScriptPromise = null; // allow a retry on the next exercise
				reject(new Error('Could not load ' + script.src));
			};
			document.head.appendChild(script);
		});
	}
	return sqljsScriptPromise;
}

async function getInitSqlJs() {
	if(typeof window === 'undefined') {
		// On the server.
		throw new Error('You can not call getInitSql from the server. Load queryFactory instead of queryFactory_client');
	}
	if(typeof __SQLJS_VERSION__ === 'undefined') {
		throw new Error('__SQLJS_VERSION__ is not defined. Check the DefinePlugin in the webpack config.');
	}

	await loadSqljsScript(__SQLJS_VERSION__);

	// sql-wasm.js asks for sql-wasm.wasm by name; serve it from the same versioned folder.
	return await window.initSqlJs({
		locateFile: (file: string) => sqljsAssetUrl(__SQLJS_VERSION__, file)
	});
}


/*
	Returns columns and rows for the solution

	Can only be run on the server side.
	No error handling, as we want to have this fail ASAP if an error is in a template.
*/
async function proto_queryFactory_getSolutionResults(json: any, SQL: any): Promise<{ rows: any[], titles: string[], error: string | null }> {
	// If Window is defined, then we are in a browser.
	// Otherwise, on the server.
	if(typeof window !== 'undefined') throw new Error('You can not run queryFactory_updateSolutionResults on the client');

	const db = new SQL.Database();

	db.exec(return_create_tables(json));
	db.exec(return_insert_intos(json));

	const sql = ''+fill_template(json.solution_sql, json.template_values);

	// We only typically get issues during development. Include the SQL to make debugging easier.
	try {
		const res = db.exec(sql);

		// Look to see if we should re-order the results.
		// Can be an issue if the server v. client happens to choose a different sort order.
		if(sql.toLowerCase().indexOf('order by') === -1) {
			apply_default_sort_if_no_order_by_clause(res[0].values);
		}
		
		if(res.length !== 1) throw new Error('queryFactory solution found length not equal to 1, '+ sql);

		if(typeof res[0].values == 'undefined') {
			console.log(sql);
			console.log(res);
			throw new Error('No values returned for '+ sql);
		}

		// use structuredClone to avoid issues with the closing the db.
		return {
			titles: structuredClone(res[0].columns), 
			rows: structuredClone(res[0].values),
			error: null,
		};

	} catch (e) {
		throw new Error('proto_queryFactory_getSolutionResults error "'+e +'", for SQL ' + sql);
	} finally {
		db.close();
	}
	

}



/*
	Returns columns and rows for the client

	Can be run on the server side or client side.
*/
async function proto_queryFactory_getClientResults(json: any, SQL: any): Promise<{ rows: any[], titles: string[], error: string | null }> {
	let db;
	let res;

	// Don't run query if there isn't a client SQL statement.
	if(	typeof json.client_sql === 'undefined' ||
		json.client_sql === null ||
		json.client_sql.length < 2) 
			return { titles: [], rows: [], error: null };

	// Run query
	try {
		db = new SQL.Database();
		
		// Create sql database
		db.exec(return_create_tables(json));
		db.exec(return_insert_intos(json));
		
		// Run query
		res = db.exec(json.client_sql);

		// Look to see if we should re-order the results.
		// Can be an issue if the server v. client happens to choose a different sort order.
		if(json.client_sql.toLowerCase().indexOf('order by') === -1) {
			apply_default_sort_if_no_order_by_clause(res[0].values);
		}

		// Results can zero at this point, for example WHERE false 
		if(res.length !== 1) {
			return { titles: [], rows: [], error: 'No records returned'};	
		}

		return {
			titles: structuredClone(res[0].columns), 
			rows: structuredClone(res[0].values),
			error: null,
		};

	} catch (e: any) {		
		let message = '';
		
		if(typeof e === 'string') {
			message = 'Error ' + e;
		} else if( e instanceof Error) {
			if(e.message === "Cannot read properties of undefined (reading 'values')") {
				message = 'No rows returned';
			} else {
				message = 'Error ' + e.message;
			}
		} else {
			throw new Error('Invalid option for proto_queryfacotry_getclientresults')
		}
		return { titles: [], rows: [], error: message };

	} finally {
		db.close();
	}


}

async function queryFactory_getClientResults(json: any): Promise<{ rows: any[], titles: string[], error: string | null }> {
	const SQL = await getInitSqlJs()
	return proto_queryFactory_getClientResults(json, SQL);
}


export { 
		queryFactory_getClientResults,
		proto_queryFactory_getSolutionResults, proto_queryFactory_getClientResults 
	};