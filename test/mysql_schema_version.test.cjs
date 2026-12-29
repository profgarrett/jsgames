// An empty database must read as schema version 0, so the first install through
// /api/sql works. run_mysql_query wraps ER_NO_SUCH_TABLE, which used to hide it.

const { test } = require('node:test');
const assert = require('node:assert');

const { is_no_such_table_error, make_db_unavailable_error, db_health_error_code } = require('../src/server/mysql.ts');

test('recognises a raw ER_NO_SUCH_TABLE', () => {
	assert.strictEqual(is_no_such_table_error({ code: 'ER_NO_SUCH_TABLE' }), true);
});

test('recognises one wrapped by run_mysql_query', () => {
	const wrapped = make_db_unavailable_error({ code: 'ER_NO_SUCH_TABLE', message: "Table 'x.schema_version' doesn't exist" });
	assert.strictEqual(is_no_such_table_error(wrapped), true);
});

test('does not match other errors', () => {
	assert.strictEqual(is_no_such_table_error(make_db_unavailable_error({ code: 'ECONNREFUSED' })), false);
	assert.strictEqual(is_no_such_table_error({ code: 'ER_PARSE_ERROR' }), false);
	assert.strictEqual(is_no_such_table_error(null), false);
});

// /api/health's error_code. An empty database must not read as healthy or as plain
// "unreachable": it needs a different fix (right database name, import, or /api/sql).
test('health reports an empty database as DB_NOT_INSTALLED', () => {
	const wrapped = make_db_unavailable_error({ code: 'ER_NO_SUCH_TABLE', message: "Table 'excelfun_v3a.users' doesn't exist" });
	assert.strictEqual(db_health_error_code(wrapped), 'DB_NOT_INSTALLED');
});

test('health reports an unreachable database as DB_UNAVAILABLE, anything else as SERVER_ERROR', () => {
	assert.strictEqual(db_health_error_code(make_db_unavailable_error({ code: 'ECONNREFUSED' })), 'DB_UNAVAILABLE');
	assert.strictEqual(db_health_error_code({ code: 'ER_ACCESS_DENIED_ERROR' }), 'DB_UNAVAILABLE');
	assert.strictEqual(db_health_error_code(new Error('boom')), 'SERVER_ERROR');
});
