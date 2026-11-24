// Study marks: chapters are reviewed by how long ago they were finished,
// not by course week.
//
//   study_marks - per student, chapter and element ('terms' = the
//     definitions level, 'questions' = the multiple-choice level). completed_at
//     is when the element was last finished: every item answered correctly in
//     one pass of its level, or every item of it in one review. The mark shown
//     (green, light green, red, black) comes from its age; see
//     src/shared/studyMarks.ts. pass_started_at is when the current, not yet
//     finished, level pass began (null when none). Rebuilt from study_answers
//     by rebuild_study_marks() in src/server/studyStore.ts.
//
//   study_reviews / study_review_items - one row per review a student starts,
//     and the items it asked, so the server can tell when every item of an
//     element in that review has been answered correctly.
//
//   study_answers.idreview - the review an answer belongs to (setting 'review').
//     review_week is no longer written.

// REMINDER: DO NOT prefix tables with the database name.
module.exports.sql30 = [

	`CREATE TABLE study_marks (
		iduser INT NOT NULL,
		course VARCHAR(64) NOT NULL,
		chapter VARCHAR(128) NOT NULL,
		element VARCHAR(16) NOT NULL,
		completed_at DATETIME NULL,
		pass_started_at DATETIME NULL,
		PRIMARY KEY (iduser, course, chapter, element)
	);`,

	`CREATE TABLE study_reviews (
		idreview INT NOT NULL AUTO_INCREMENT,
		iduser INT NOT NULL,
		course VARCHAR(64) NOT NULL,
		created_at DATETIME NOT NULL,
		PRIMARY KEY (idreview),
		INDEX study_reviews_user_idx (iduser ASC)
	);`,

	`CREATE TABLE study_review_items (
		idreview INT NOT NULL,
		item_id VARCHAR(255) NOT NULL,
		chapter VARCHAR(128) NOT NULL,
		element VARCHAR(16) NOT NULL,
		PRIMARY KEY (idreview, item_id)
	);`,

	'ALTER TABLE study_answers ADD COLUMN idreview INT NULL;',

	'INSERT INTO schema_version (idversion) VALUES (30);',
];
