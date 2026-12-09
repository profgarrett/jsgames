/*
	Which Excel.fun tutorials (the /ifgame levels) go with which book chapter.

	Tutorials are reached from their chapter page: the chapter's study bar
	shows a Tutorials button next to Definitions and Problems (see
	ChapterStudyBar.tsx). A chapter missing from this list has no tutorials.

	Keyed by "<course>/<lesson folder>", the same two parts chapterFromSlug in
	studyFormat.ts returns for a chapter page. Each code must be a real level
	in IfLevels (src/shared/IfLevelSchema.ts); test/chapterTutorials.test.cjs
	checks that, and that every chapter folder exists.
*/

export const CHAPTER_TUTORIALS: Readonly<Record<string, readonly string[]>> = {
	'course_ais/excel01-input-formats': ['math1', 'math2', 'math3', 'math4'],
	'course_ais/excel03-functions': ['functions1', 'functionsdates', 'functionstext1', 'functionstext2'],
	'course_ais/excel05-xlookup': ['financial1', 'financial2'],
	'course_ais/excel06-if': ['if1', 'if2', 'if3', 'if4', 'if5', 'if6', 'if7'],
};

// Tutorial codes for one chapter, in order; [] when it has none.
export const tutorialsForChapter = (course: string, folder: string): string[] =>
	[...(CHAPTER_TUTORIALS[`${course}/${folder}`] ?? [])];
