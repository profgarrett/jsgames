/*
	The "unassigned" section: a home for new accounts that are in no real section.

	Created by sql/sql31.js. Rules (decided 2026-12-28):
		- A NEW account that joins no section when it is created goes in here, as a
		  student: Google sign-up without a join code, Prolific without one, or an
		  account made on the admin page with no section.
		- An account leaves it as soon as it joins a real section, by join code or by
		  the admin enrolling it.
		- Accounts that existed before version 31 are not added.

	Both functions are best-effort: they log and carry on rather than throw, so a
	problem with this group can never block a login or an enrollment. If the
	section does not exist (schema older than 31), they do nothing.

	`query` is injectable for tests; it defaults to run_mysql_query.
*/
import { run_mysql_query } from './mysql';
import { log_error } from './network';

// @ts-ignore -- plain CommonJS, shared with the migration
import { UNASSIGNED_SECTION_CODE } from './../../sql/sql31.js';

type Query = (sql: string, values?: any[]) => Promise<any>;

export { UNASSIGNED_SECTION_CODE };

// The section's id, or null when it does not exist yet.
async function unassigned_idsection(query: Query): Promise<number | null> {
	const rows = await query('SELECT idsection FROM sections WHERE code = ? LIMIT 1', [UNASSIGNED_SECTION_CODE]);
	return rows.length > 0 ? rows[0].idsection : null;
}

/**
	Put a newly created account in the unassigned section. Call only for accounts
	that were just created with no section.
*/
export async function add_new_account_to_unassigned(iduser: number, query: Query = run_mysql_query): Promise<void> {
	try {
		const idsection = await unassigned_idsection(query);
		if (idsection === null) return;

		// IGNORE: the unique (iduser, idsection) index from sql27 makes a repeat a no-op.
		await query(
			'INSERT IGNORE INTO users_sections (iduser, idsection, role) VALUES (?, ?, ?)',
			[iduser, idsection, 'student']);
	} catch (e) {
		log_error(e);
	}
}

/**
	Take accounts out of the unassigned section because they just joined
	`joined_idsection`. Does nothing when that section IS the unassigned one.
*/
export async function remove_from_unassigned(iduser: number | number[], joined_idsection: number,
		query: Query = run_mysql_query): Promise<void> {
	try {
		const ids = Array.isArray(iduser) ? iduser : [iduser];
		if (ids.length === 0) return;

		const idsection = await unassigned_idsection(query);
		if (idsection === null || idsection === joined_idsection) return;

		await query(
			'DELETE FROM users_sections WHERE idsection = ? AND role = ? AND iduser IN (?)',
			[idsection, 'student', ids]);
	} catch (e) {
		log_error(e);
	}
}
