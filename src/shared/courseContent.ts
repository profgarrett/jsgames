/*
	Pure parsers for course page content, shared by the browser and the server.

	The browser has always read Key Terms (bold bullets) and Practice Questions
	straight out of a page's markdown (see PageFlashcards.tsx and PageQuiz.tsx).
	The study system (src/server/studyIndex.ts) needs exactly the same items on
	the server, so the parsers live here and the page components re-export them.
	Nothing in this file may import React or browser-only code: the production
	build compiles src/shared for the server with Babel.

	Item identity
	-------------
	Every study item has a stable id that survives rewording:

	- A practice question carries a code written at the end of its line in
	  braces, e.g.

		1. Which describes the difference between hacking and social engineering? {ais09-fraud-techniques-q001}

	  The code is stripped from the prompt, so students never see it. Codes
	  are written once by scripts/stamp-question-codes.cjs, and the build stops
	  (scripts/check-question-codes.cjs) when any question is missing one.

	- A term's id is its chapter folder plus the term itself, lower-cased:
	  "term:ais09-fraud-techniques:adware".
*/

export interface IQuizQuestion {
	prompt: string;
	// Answers in the order they were authored. The first entry is the correct one.
	answers: string[];
	// Slug of the page this question came from. Set by extractQuizQuestions
	// when given a page argument; used to log each answer against the page it
	// actually belongs to when a quiz merges questions from several pages.
	page?: string;
	// Stable code from the end of the question line ("ais09-fraud-techniques-q001"),
	// or undefined when the question has not been given one yet.
	code?: string;
}

export interface IFlashcard {
	term: string;
	definition: string;
}

/*
	Strip inline markdown (bold, italic, inline code, links) so answers read
	cleanly when rendered as plain text.
*/
export const stripInlineMarkdown = (text: string): string =>
	text
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/\*\*([^*]+)\*\*/g, '$1')
		.replace(/(?<!\*)\*(?!\*)([^*]+)\*(?!\*)/g, '$1')
		.replace(/`([^`]+)`/g, '$1')
		.trim();


////////////////////////////////////////////////////////////////////////
//  Question codes
////////////////////////////////////////////////////////////////////////

// A code is a slug ending in -q and at least three digits, in braces, at the
// very end of the question line.
export const QUESTION_CODE_RE = /\s*\{([a-z0-9][a-z0-9_-]*-q\d{3,})\}\s*$/i;

// Any {...} at the end of a question line, valid or not. Used by the build
// check to report malformed codes rather than silently ignoring them.
export const TRAILING_BRACES_RE = /\s*\{([^{}]*)\}\s*$/;

/*
	Split "Prompt text {code}" into its prompt and code. A line with no code
	comes back unchanged with code undefined.
*/
export const splitQuestionCode = (line: string): { text: string; code?: string } => {
	const match = (line ?? '').match(QUESTION_CODE_RE);
	if (!match) return { text: line };
	return { text: line.slice(0, match.index).trimEnd(), code: match[1].toLowerCase() };
};

/*
	The prefix every code on a page starts with: the lesson folder for an
	index page ("course_ais/ais09-fraud-techniques/index" ->
	"ais09-fraud-techniques"), or folder-file for any other page
	("course_ais/exams/exam2" -> "exams-exam2").
*/
export const questionCodePrefix = (pageSlug: string): string => {
	const parts = (pageSlug ?? '').replace(/\.md$/, '').split('/').filter(Boolean);
	if (parts.length === 0) return '';
	const last = parts[parts.length - 1].toLowerCase();
	if (last === 'index') return (parts[parts.length - 2] ?? 'index').toLowerCase();
	const folder = parts.length > 1 ? parts[parts.length - 2].toLowerCase() : '';
	return folder ? `${folder}-${last}` : last;
};

export const formatQuestionCode = (prefix: string, n: number): string =>
	`${prefix}-q${String(n).padStart(3, '0')}`;


////////////////////////////////////////////////////////////////////////
//  Practice Questions
////////////////////////////////////////////////////////////////////////

/*
	Extract multiple-choice questions from the "## Practice Questions" section of
	a page's markdown.

	The authoring convention (see static/pages/course_dv/dv01-eda/index.md) is an
	ordered list of questions, each followed by an indented bullet list of
	answers, where THE FIRST ANSWER IS THE CORRECT ONE:

		## Practice Questions

		1. Who first introduced Exploratory Data Analysis? {dv01-eda-q001}
		   - John Tukey
		   - Frank Anscombe
		   - Edward Tufte

	Ordered list markers may be `1.` or `1)` (markdown renumbers automatically,
	so the source usually repeats `1.`). Answer bullets may use `-`, `*`, or `+`.
	Questions with fewer than two answers are skipped. A trailing {code} is
	removed from the prompt and returned as `code`.

	`page`, when given, is stamped onto every returned question (see
	IQuizQuestion.page) so a quiz built from several pages' markdown can still
	log each answer against the page it actually came from.
*/
export const extractQuizQuestions = (markdown: string, page?: string): IQuizQuestion[] => {
	if (!markdown) return [];

	const lines = markdown.split(/\r?\n/);
	const questions: IQuizQuestion[] = [];

	let inSection = false;
	let current: IQuizQuestion | null = null;

	const finish = (): void => {
		if (current && current.answers.length >= 2) questions.push(current);
		current = null;
	};

	for (const line of lines) {
		const heading = line.match(/^(#{1,6})\s+(.+?)\s*$/);

		if (heading) {
			const level = heading[1].length;
			const text = heading[2].trim().toLowerCase();

			if (!inSection) {
				// Start collecting once we hit the Practice Questions heading.
				if (text === 'practice questions') inSection = true;
				continue;
			}

			// Inside the section: a same-or-higher level heading ends it.
			// Deeper headings (e.g. ### within the section) are ignored.
			if (level <= 2) {
				finish();
				inSection = false;
			}
			continue;
		}

		if (!inSection) continue;

		const questionMatch = line.match(/^\s{0,3}\d+[.)]\s+(.+?)\s*$/);
		if (questionMatch) {
			finish();
			const { text, code } = splitQuestionCode(questionMatch[1]);
			const prompt = stripInlineMarkdown(text);
			current = prompt ? { prompt, answers: [], page } : null;
			if (current && code) current.code = code;
			continue;
		}

		const answerMatch = line.match(/^[ \t]+[-*+]\s+(.+?)\s*$/);
		if (answerMatch && current) {
			const answer = stripInlineMarkdown(answerMatch[1]);
			if (answer) current.answers.push(answer);
			continue;
		}
	}

	finish();

	return questions;
};

/*
	Every question line in the Practice Questions section, with its line
	number, whether or not it has enough answers to be quizzed on. Used by the
	code-stamping script and the build check, which must see every question
	an author wrote.
*/
export interface IQuestionLine {
	lineIndex: number;
	text: string;
	code?: string;
	// The raw trailing {...} when present but not a valid code.
	badCode?: string;
}

export const findQuestionLines = (markdown: string): IQuestionLine[] => {
	if (!markdown) return [];
	const found: IQuestionLine[] = [];
	let inSection = false;

	markdown.split(/\r?\n/).forEach((line, lineIndex) => {
		const heading = line.match(/^(#{1,6})\s+(.+?)\s*$/);
		if (heading) {
			const level = heading[1].length;
			const text = heading[2].trim().toLowerCase();
			if (!inSection) {
				if (text === 'practice questions') inSection = true;
			} else if (level <= 2) {
				inSection = false;
			}
			return;
		}
		if (!inSection) return;

		const questionMatch = line.match(/^\s{0,3}\d+[.)]\s+(.+?)\s*$/);
		if (!questionMatch) return;

		const { text, code } = splitQuestionCode(questionMatch[1]);
		const entry: IQuestionLine = { lineIndex, text };
		if (code) {
			entry.code = code;
		} else {
			const braces = questionMatch[1].match(TRAILING_BRACES_RE);
			if (braces) entry.badCode = braces[1];
		}
		found.push(entry);
	});

	return found;
};


////////////////////////////////////////////////////////////////////////
//  Key Terms
////////////////////////////////////////////////////////////////////////

/*
	Extract term/definition flashcards from a markdown string.

	Terms are "marked" using the bold-bullet convention already used throughout
	the course content, e.g.

		- **Primary Key**: A unique identifier for each record in a table.

	The leading list marker may be `-`, `*`, or `+`, and the separator between
	the bold term and its definition may be `:` or `-`. Inline bold markers
	inside the definition are stripped so cards read cleanly.
*/
export const extractFlashcards = (markdown: string): IFlashcard[] => {
	if (!markdown) return [];

	const cards: IFlashcard[] = [];
	const seen = new Set<string>();

	// Match:  - **Term**: definition
	//         [indent][marker] [**Term**] [: or -] [definition]
	const lineRegex = /^\s*[-*+]\s+\*\*([^*]+?)\*\*\s*[:\-–—]\s+(.+?)\s*$/;

	for (const rawLine of markdown.split(/\r?\n/)) {
		const match = rawLine.match(lineRegex);
		if (!match) continue;

		const term = match[1].trim();
		// Strip any leftover markdown emphasis / inline code from the definition.
		const definition = match[2]
			.replace(/\*\*([^*]+)\*\*/g, '$1')
			.replace(/(?<!\*)\*(?!\*)([^*]+)\*(?!\*)/g, '$1')
			.replace(/`([^`]+)`/g, '$1')
			.trim();

		if (!term || !definition) continue;

		const key = term.toLowerCase();
		if (seen.has(key)) continue; // skip duplicate terms
		seen.add(key);

		cards.push({ term, definition });
	}

	return cards;
};

// "term:ais09-fraud-techniques:adware" -- chapter folder plus the term.
export const termItemId = (chapterFolder: string, term: string): string =>
	`term:${(chapterFolder ?? '').toLowerCase()}:${(term ?? '').trim().toLowerCase().replace(/\s+/g, ' ')}`;


////////////////////////////////////////////////////////////////////////
//  Course hubs
////////////////////////////////////////////////////////////////////////

export interface IHubChapter {
	// "course_ais/ais09-fraud-techniques/index"
	slug: string;
	// "ais09-fraud-techniques"
	folder: string;
	// Description after the link, or the link text.
	title: string;
	// "Module 3: Controls and Fraud"
	module: string;
	// "Week 10"
	week: string;
	// Position of the week in the hub, 0-based. Chapters under no week heading get -1.
	weekIndex: number;
	// "2026-10-19" from "### Week 10 - October 19, 2026"; null when the heading has no date.
	weekDate: string | null;
}

export interface IHubWeek {
	label: string;
	module: string;
	index: number;
	date: string | null;
}

export interface ICourseHub {
	// "course_ais"
	course: string;
	title: string;
	weeks: IHubWeek[];
	chapters: IHubChapter[];
}

const MONTH_NUMBERS: Record<string, number> = {
	jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

/*
	Read a date out of a week heading: "Week 3 - August 31, 2026" -> "2026-08-31".
	Also accepts "Aug. 31, 2026" and "8/31/2026". Returns null otherwise. These
	dates are informational: they mark the current week, never a deadline.
*/
export const parseWeekDate = (heading: string): string | null => {
	const text = heading ?? '';
	const pad = (n: number): string => String(n).padStart(2, '0');

	const named = text.match(/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})\b/i);
	if (named) {
		const month = MONTH_NUMBERS[named[1].toLowerCase()];
		if (month) return `${named[3]}-${pad(month)}-${pad(Number(named[2]))}`;
	}

	const numeric = text.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
	if (numeric) return `${numeric[3]}-${pad(Number(numeric[1]))}-${pad(Number(numeric[2]))}`;

	return null;
};

const plainHubText = (text: string): string => text
	.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
	.replace(/[*_`]/g, '')
	.replace(/\s+/g, ' ')
	.trim();

const WEEK_LABEL_RE = /\s*[-–—,:(]\s*.*$/;

/*
	Turn a course hub (static/pages/<course>/index.md) into its weeks and
	chapters. Only bulleted or numbered links to a lesson folder in the same
	course count as chapters (`ais09-fraud-techniques/index`, or the absolute
	`/pages/course_ais/ais09-fraud-techniques/index`). External links, links to
	other courses, exam pages and HTML comments are skipped.
*/
export const parseCourseHub = (markdown: string, course: string): ICourseHub => {
	const hub: ICourseHub = { course, title: '', weeks: [], chapters: [] };
	if (!markdown) return hub;

	const seen = new Set<string>();
	let module = '';
	let week: IHubWeek | null = null;
	let inFence = false;

	const text = markdown.replace(/<!--[\s\S]*?-->/g, '');

	for (const line of text.split(/\r?\n/)) {
		if (/^\s*(```|~~~)/.test(line)) {
			inFence = !inFence;
			continue;
		}
		if (inFence) continue;

		const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
		if (heading) {
			const level = heading[1].length;
			const headingText = plainHubText(heading[2]);
			if (level === 1) {
				if (!hub.title) hub.title = headingText;
			} else if (level === 2) {
				module = headingText;
				week = null;
			} else {
				week = {
					label: headingText.replace(WEEK_LABEL_RE, '').trim() || headingText,
					module,
					index: hub.weeks.length,
					date: parseWeekDate(headingText),
				};
				hub.weeks.push(week);
			}
			continue;
		}

		if (!/^\s*(?:[-*+]|\d+[.)])\s+/.test(line)) continue;

		const LINK_RE = /(!?)\[([^\]]*)\]\(([^)\s]+)\)/g;
		for (let match = LINK_RE.exec(line); match !== null; match = LINK_RE.exec(line)) {
			const [whole, imageMarker, linkText, rawHref] = match;
			if (imageMarker) continue;

			let href = rawHref.split('#')[0].split('?')[0];
			if (/^[a-z]+:/i.test(href)) continue;
			if (href.startsWith('/pages/')) href = href.slice('/pages/'.length);
			else if (href.startsWith('/')) continue;
			else href = `${course}/${href.replace(/^\.\//, '')}`;

			const parts = href.replace(/\/index$/, '').replace(/\.md$/, '').split('/').filter(Boolean);
			// course/folder only: no other courses, no deeper pages.
			if (parts.length !== 2 || parts[0] !== course) continue;
			const folder = parts[1];
			if (folder === 'exams' || seen.has(folder)) continue;
			seen.add(folder);

			const rest = line.slice(match.index + whole.length).split(/\[[^\]]*\]\(/)[0];
			const description = plainHubText(rest.replace(/^\s*[:\-–—]\s*/, ''));

			hub.chapters.push({
				slug: `${course}/${folder}/index`,
				folder,
				title: description || plainHubText(linkText) || folder,
				module,
				week: week ? week.label : '',
				weekIndex: week ? week.index : -1,
				weekDate: week ? week.date : null,
			});
		}
	}

	return hub;
};

/*
	Index of the hub week that contains `today` (a "YYYY-MM-DD" string): the
	last dated week whose date is on or before today. Before the first dated
	week, returns the first week; with no dated weeks at all, the last week.
	Returns -1 for a hub with no weeks.
*/
export const currentWeekIndex = (weeks: IHubWeek[], today: string): number => {
	if (!weeks || weeks.length === 0) return -1;
	const dated = weeks.filter((w) => w.date !== null);
	if (dated.length === 0) return weeks[weeks.length - 1].index;

	let current = -1;
	for (const w of dated) {
		if ((w.date as string) <= today) current = w.index;
	}
	return current === -1 ? dated[0].index : current;
};


////////////////////////////////////////////////////////////////////////
//  Exam review pages
////////////////////////////////////////////////////////////////////////

/*
	Chapter folders an exam review page pulls in with {{lesson-folder}}
	references (see src/app/pages/PageExamOutcomes.ts). Only bare folder names
	and course/folder references inside the same course are returned.
*/
export const extractExamChapterFolders = (markdown: string, course: string): string[] => {
	if (!markdown) return [];
	const folders: string[] = [];
	const REF_RE = /\{\{([^{}]+)\}\}/g;

	for (let match = REF_RE.exec(markdown); match !== null; match = REF_RE.exec(markdown)) {
		const parts = match[1].trim().replace(/\/index$/, '').split('/').filter(Boolean);
		let folder = '';
		if (parts.length === 1) folder = parts[0];
		else if (parts.length === 2 && parts[0] === course) folder = parts[1];
		if (folder && !folders.includes(folder)) folders.push(folder);
	}

	return folders;
};
