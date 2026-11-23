// Unified tutorial system: one answer log, a stored review schedule, and the
// course hub each section uses.
//
//   study_answers - the answer log. One row per answer from any setting:
//     level1 / level2 (chapter levels), daily, old_terms, new_terms (reviews),
//     practice (the chapter quiz) and live (live class quizzes). item_id is a
//     question's {code} or a term's "term:<folder>:<term>" id (see
//     src/shared/courseContent.ts), so wording can change without losing
//     history. review_week is the Monday ("YYYY-MM-DD", Eastern) of a weekly
//     term review. idquizview is set on rows imported from the old quizviews
//     table, and its unique index keeps that import from running twice.
//
//   study_item_states - per student and item: step on the 1/3/7/14/30-day
//     schedule, next review day, and counts. Derived from study_answers (see
//     src/shared/studySchedule.ts) and stored so "what is due" is a fast
//     lookup. due_day is CHAR(10) "YYYY-MM-DD" rather than DATE so the driver
//     never shifts it across time zones.
//
//   sections.course - which course hub a section uses ("course_ais"). Null
//     means not linked; students can still pick any course themselves.

// REMINDER: DO NOT prefix tables with the database name.
module.exports.sql29 = [

	`CREATE TABLE study_answers (
		idanswer INT NOT NULL AUTO_INCREMENT,
		iduser INT NOT NULL,
		item_id VARCHAR(255) NOT NULL,
		course VARCHAR(64) NOT NULL,
		chapter VARCHAR(128) NOT NULL,
		setting VARCHAR(16) NOT NULL,
		review_week CHAR(10) NULL,
		response VARCHAR(1000) NULL,
		correct TINYINT(1) NOT NULL,
		first_try TINYINT(1) NOT NULL DEFAULT 1,
		answer_datetime DATETIME NOT NULL,
		idquizview INT NULL,
		PRIMARY KEY (idanswer),
		INDEX study_answers_user_item_idx (iduser ASC, item_id ASC),
		INDEX study_answers_user_course_idx (iduser ASC, course ASC, setting ASC),
		INDEX study_answers_course_item_idx (course ASC, item_id ASC),
		UNIQUE INDEX study_answers_idquizview_UNIQUE (idquizview ASC)
	);`,

	`CREATE TABLE study_item_states (
		iduser INT NOT NULL,
		item_id VARCHAR(255) NOT NULL,
		course VARCHAR(64) NOT NULL,
		chapter VARCHAR(128) NOT NULL,
		step TINYINT NOT NULL,
		due_day CHAR(10) NOT NULL,
		miss_count INT NOT NULL DEFAULT 0,
		correct_count INT NOT NULL DEFAULT 0,
		answer_count INT NOT NULL DEFAULT 0,
		first_correct TINYINT(1) NOT NULL,
		first_answer DATETIME NOT NULL,
		last_answer DATETIME NOT NULL,
		PRIMARY KEY (iduser, item_id),
		INDEX study_item_states_course_idx (course ASC, iduser ASC)
	);`,

	'ALTER TABLE sections ADD COLUMN course VARCHAR(64) NULL;',

	'INSERT INTO schema_version (idversion) VALUES (29);',
];
