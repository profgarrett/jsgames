// Version 31: the "unassigned" section, and the admin account from secret.js.
//
//   sections 'unassigned' - holds new accounts that join no real section
//     (signed up without a join code, Prolific without one, or created on the admin
//     page with no section). See src/server/unassigned.ts. An account leaves it as
//     soon as it joins a real section. Existing accounts are NOT added.
//     Its dates span every semester so it never shows as closed.
//
//   The admin account is NOT created here: it needs a bcrypt hash made at run time
//   from ADMIN_OVER_PASSWORD, so update_mysql_database_schema() in
//   src/server/mysql.ts calls _update_create_admin31() after these statements and
//   only then records version 31 (see SQL31_VERSION below). That way a failure
//   creating the admin leaves the version at 30 and /api/sql can simply be re-run.

// REMINDER: DO NOT prefix tables with the database name.
module.exports.UNASSIGNED_SECTION_CODE = 'unassigned';

module.exports.sql31 = [
	// IGNORE: sections.code is unique, so an existing 'unassigned' section is kept.
	`INSERT IGNORE INTO sections (code, title, year, term, opens, closes, levels)
		VALUES ('unassigned', 'Unassigned students', 2026, 'Any', '2000-01-01', '2099-12-31', NULL);`,
];

module.exports.SQL31_VERSION = [
	'INSERT INTO schema_version (idversion) VALUES (31);',
];
