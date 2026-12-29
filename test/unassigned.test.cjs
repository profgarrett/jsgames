// The "unassigned" section (src/server/unassigned.ts, sql/sql31.js) and the admin
// account created by schema version 31 (_update_create_admin31 in mysql.ts).
// Both take an injectable query function, faked here.

const { test, describe } = require('node:test');
const assert = require('node:assert');
const bcrypt = require('bcryptjs');

const { add_new_account_to_unassigned, remove_from_unassigned, UNASSIGNED_SECTION_CODE } = require('../src/server/unassigned.ts');
const { _update_create_admin31 } = require('../src/server/mysql.ts');
const { sql31, SQL31_VERSION } = require('../sql/sql31.js');

// A fake run_mysql_query: answers SELECTs from `answers` (matched by substring) and
// records every call.
function fake_db(answers = {}) {
	const calls = [];
	const query = async (sql, values) => {
		calls.push({ sql: sql.replace(/\s+/g, ' ').trim(), values });
		for (const [needle, rows] of Object.entries(answers)) {
			if (sql.includes(needle)) return typeof rows === 'function' ? rows(sql, values, calls) : rows;
		}
		return { affectedRows: 1, insertId: 99 };
	};
	return { query, calls };
}

const SECTION = { 'FROM sections WHERE code': [{ idsection: 7 }] };
const NO_SECTION = { 'FROM sections WHERE code': [] };
const writes = calls => calls.filter(c => !c.sql.startsWith('SELECT'));

describe('sql31', () => {
	test('creates the unassigned section and records version 31 separately', () => {
		assert.strictEqual(UNASSIGNED_SECTION_CODE, 'unassigned');
		assert.match(sql31.join(' '), /INSERT IGNORE INTO sections .*'unassigned', 'Unassigned students'/s);
		assert.ok(!sql31.join(' ').includes('schema_version'), 'version must be written only after the admin step');
		assert.deepStrictEqual(SQL31_VERSION, ['INSERT INTO schema_version (idversion) VALUES (31);']);
	});
});

describe('add_new_account_to_unassigned', () => {
	test('adds the account as a student', async () => {
		const db = fake_db(SECTION);
		await add_new_account_to_unassigned(42, db.query);
		assert.deepStrictEqual(writes(db.calls).map(c => c.values), [[42, 7, 'student']]);
		assert.match(writes(db.calls)[0].sql, /^INSERT IGNORE INTO users_sections/);
	});

	test('does nothing when the section does not exist yet (schema before 31)', async () => {
		const db = fake_db(NO_SECTION);
		await add_new_account_to_unassigned(42, db.query);
		assert.strictEqual(writes(db.calls).length, 0);
	});

	test('never throws, so a login is never blocked by it', async () => {
		const quiet = console.log;
		console.log = () => {};
		try {
			await add_new_account_to_unassigned(42, async () => { throw new Error('db down'); });
		} finally {
			console.log = quiet;
		}
	});
});

describe('remove_from_unassigned', () => {
	test('removes the student membership after joining a real section', async () => {
		const db = fake_db(SECTION);
		await remove_from_unassigned(42, 3, db.query);
		const w = writes(db.calls);
		assert.strictEqual(w.length, 1);
		assert.match(w[0].sql, /^DELETE FROM users_sections WHERE idsection = \? AND role = \? AND iduser IN \(\?\)/);
		assert.deepStrictEqual(w[0].values, [7, 'student', [42]]);
	});

	test('handles a list of accounts (bulk enrollment)', async () => {
		const db = fake_db(SECTION);
		await remove_from_unassigned([1, 2, 3], 3, db.query);
		assert.deepStrictEqual(writes(db.calls)[0].values, [7, 'student', [1, 2, 3]]);
	});

	test('does nothing when the section joined IS the unassigned one', async () => {
		const db = fake_db(SECTION);
		await remove_from_unassigned(42, 7, db.query);
		assert.strictEqual(writes(db.calls).length, 0);
	});

	test('does nothing for an empty list or a missing section', async () => {
		const a = fake_db(SECTION);
		await remove_from_unassigned([], 3, a.query);
		assert.strictEqual(a.calls.length, 0);
		const b = fake_db(NO_SECTION);
		await remove_from_unassigned(42, 3, b.query);
		assert.strictEqual(writes(b.calls).length, 0);
	});
});

describe('_update_create_admin31', () => {
	const config = { ADMIN_USERNAME: ' Admin@Example.com ', ADMIN_OVER_PASSWORD: 'correct horse battery' };

	test('creates the admin with ADMIN_OVER_PASSWORD and makes it faculty of unassigned', async () => {
		let created = false;
		const db = fake_db({
			'FROM users WHERE username': () => created ? [{ iduser: 5 }] : [],
			'INSERT INTO users ': () => { created = true; return { affectedRows: 1, insertId: 5 }; },
			...SECTION,
		});
		const r = await _update_create_admin31(db.query, config);
		assert.deepStrictEqual(r, { username: 'admin@example.com', created: true });

		const insert = db.calls.find(c => c.sql.startsWith('INSERT INTO users '));
		assert.strictEqual(insert.values[0], 'admin@example.com');
		assert.ok(bcrypt.compareSync('correct horse battery', insert.values[1]), 'password hash must match ADMIN_OVER_PASSWORD');

		const faculty = db.calls.find(c => c.sql.startsWith('INSERT IGNORE INTO users_sections'));
		assert.deepStrictEqual(faculty.values, [5, 7, 'faculty']);
	});

	test('leaves an existing admin account and its password alone', async () => {
		const db = fake_db({ 'FROM users WHERE username': [{ iduser: 5 }], ...SECTION });
		const r = await _update_create_admin31(db.query, config);
		assert.strictEqual(r.created, false);
		assert.ok(!db.calls.some(c => c.sql.startsWith('INSERT INTO users ') || c.sql.startsWith('UPDATE users')));
		assert.ok(db.calls.some(c => c.sql.startsWith('INSERT IGNORE INTO users_sections')));
	});

	test('with no ADMIN_OVER_PASSWORD, gives an unusable random password (sign in with Google)', async () => {
		let created = false;
		const db = fake_db({
			'FROM users WHERE username': () => created ? [{ iduser: 5 }] : [],
			'INSERT INTO users ': () => { created = true; return {}; },
			...SECTION,
		});
		await _update_create_admin31(db.query, { ADMIN_USERNAME: 'a@b.com', ADMIN_OVER_PASSWORD: '' });
		const insert = db.calls.find(c => c.sql.startsWith('INSERT INTO users '));
		assert.ok(!bcrypt.compareSync('', insert.values[1]));
	});

	test('refuses an empty ADMIN_USERNAME, so version 31 is not recorded', async () => {
		const db = fake_db(SECTION);
		await assert.rejects(_update_create_admin31(db.query, { ADMIN_USERNAME: '  ' }), /ADMIN_USERNAME is empty/);
	});
});
