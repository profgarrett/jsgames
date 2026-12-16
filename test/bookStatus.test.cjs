// Tests for src/app/pages/bookStatus.ts: the book page's chapter status,
// reading time, review summary, hub intro and tutorial progress.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	combinedStatus, formatReadingTime, dueChapterCodes, dueSummary, loginUrl, extractHubIntro, summarizeTutorials, tutorialsDoneText,
	extractHubExams, shortExamTitle,
} = require('../src/app/pages/bookStatus.ts');

const el = (over) => ({
	element: 'terms', total: 10, mark: 'none', done: 0, completedDay: null, nextChange: null, answered: 0, firstTryCorrect: 0, ...over,
});
const chapter = (slug, defs, qs) => ({
	slug, folder: slug.split('/')[1], title: slug, module: '', readingMinutes: 0,
	definitions: el(defs), questions: el({ element: 'questions', ...qs }),
});

describe('combinedStatus: the worse of Definitions and Problems', () => {
	test('reading-only chapters have no status', () => {
		const s = combinedStatus(chapter('course_ais/file00-setup/index', { total: 0 }, { total: 0 }));
		assert.deepStrictEqual(s, { hasContent: false, mark: 'none', started: false, label: '' });
		assert.strictEqual(combinedStatus(null).hasContent, false);
	});

	test('overdue beats review beats redo beats done', () => {
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'green' }, { mark: 'red' })).label, 'Review overdue');
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'light' }, { mark: 'red' })).mark, 'red');
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'light' }, { mark: 'green' })).label, 'Review');
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'expired' }, { mark: 'green' })).label, 'Redo');
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'expired' }, { mark: 'none' })).label, 'Redo');
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'green' }, { mark: 'green' })).label, 'Done');
	});

	test('one done and one not is Started; nothing answered is Not done', () => {
		const half = combinedStatus(chapter('c/a/index', { mark: 'green' }, { mark: 'none' }));
		assert.deepStrictEqual([half.mark, half.started, half.label], ['none', true, 'Started']);
		assert.strictEqual(combinedStatus(chapter('c/a/index', { done: 3 }, {})).label, 'Started');
		assert.strictEqual(combinedStatus(chapter('c/a/index', {}, {})).label, 'Not done');
	});

	test('an element with no items does not count', () => {
		assert.strictEqual(combinedStatus(chapter('c/a/index', { mark: 'green' }, { total: 0 })).label, 'Done');
		assert.strictEqual(combinedStatus(chapter('c/a/index', { total: 0 }, { mark: 'light' })).label, 'Review');
	});
});

describe('formatReadingTime', () => {
	test('minutes and hours', () => {
		assert.strictEqual(formatReadingTime(0), '—');
		assert.strictEqual(formatReadingTime(undefined), '—');
		assert.strictEqual(formatReadingTime(12), '12 min');
		assert.strictEqual(formatReadingTime(60), '1 h');
		assert.strictEqual(formatReadingTime(75), '1 h 15 min');
	});
});

describe('review summary', () => {
	test('lists chapters with a light or red element, by code, in order', () => {
		const chapters = [
			chapter('course_ais/ais23-development-strategies/index', { mark: 'light' }, { mark: 'green' }),
			chapter('course_ais/ais08-fraud/index', { mark: 'green' }, { mark: 'red' }),
			chapter('course_ais/ais11-security/index', { mark: 'green' }, { mark: 'green' }),
			chapter('course_ais/ais12-privacy/index', { mark: 'expired' }, {}),
			chapter('course_ais/ais13-processing-controls/index', { total: 0, mark: 'light' }, {}),
		];
		assert.deepStrictEqual(dueChapterCodes(chapters), ['ais23', 'ais08']);
	});

	test('wording', () => {
		assert.strictEqual(dueSummary([]), '');
		assert.strictEqual(dueSummary(['ais08']), 'From ais08');
		assert.strictEqual(dueSummary(['ais08', 'ais10']), 'From ais08 and ais10');
		assert.strictEqual(dueSummary(['ais08', 'ais10', 'ais23']), 'From ais08, ais10 and ais23');
		assert.strictEqual(dueSummary(['a', 'b', 'c', 'd', 'e', 'f']), 'From 6 chapters');
	});
});

describe('loginUrl', () => {
	test('carries the page to come back to', () => {
		assert.strictEqual(loginUrl('/pages/course_ais/index'), '/login/?url=%2Fpages%2Fcourse_ais%2Findex');
		assert.strictEqual(loginUrl('/study/session?course=course_ais&kind=level1'), '/login/?url=%2Fstudy%2Fsession%3Fcourse%3Dcourse_ais%26kind%3Dlevel1');
		assert.strictEqual(loginUrl('/'), '/login/');
	});
});

describe('extractHubIntro', () => {
	test('byline and description, stopping at the first module', () => {
		const md = '# Accounting Information Systems Textbook\n\n**Nathan Garrett, PhD CPA**\n\n*Department of Accounting and Information Systems*\n\n*West Virginia University*\n\n\n\nThis course introduces students to AIS. We start by covering key Excel skills,\nand then move into AIS topics.\n\n\n## Module 1: Excel Core Skills\n\nNot this.';
		assert.deepStrictEqual(extractHubIntro(md), {
			byline: ['Nathan Garrett, PhD CPA', 'Department of Accounting and Information Systems', 'West Virginia University'],
			paragraphs: ['This course introduces students to AIS. We start by covering key Excel skills, and then move into AIS topics.'],
		});
	});

	test('ignores HTML comments, even ones holding headings', () => {
		const md = '# Business Data and Visualization\n\n**Author**\n\n<!---- \n# Data Viz Study Notes\n\nhttps://example.com\n---->\n\nFirst paragraph.\n\nSecond paragraph.\n\n## Module 1: SQL';
		assert.deepStrictEqual(extractHubIntro(md), { byline: ['Author'], paragraphs: ['First paragraph.', 'Second paragraph.'] });
	});

	test('empty input', () => {
		assert.deepStrictEqual(extractHubIntro(''), { byline: [], paragraphs: [] });
	});
});

describe('tutorial progress', () => {
	test('done at the passing grade, started when attempted or open, else not started', () => {
		const t = summarizeTutorials(
			['math1', 'math2', 'math3', 'math4'],
			{ username: 'bob', math1: 92, math2: 40 },
			[{ code: 'math3', _id: 'abc' }],
		);
		assert.deepStrictEqual(t.map((x) => x.state), ['done', 'started', 'started', 'not']);
		assert.strictEqual(t[0].title, 'Math 1');
		assert.strictEqual(t[2].href, '/ifgame/level/abc/play');
		assert.strictEqual(t[3].href, '/ifgame/levels/math4/');
		assert.strictEqual(tutorialsDoneText(t), '1 of 4 done');
		assert.strictEqual(tutorialsDoneText(null), '');
	});
});

describe('extractHubExams: exam review pages a hub links to', () => {
	test('finds relative and absolute exam links in order, once each', () => {
		const md = [
			'# Course',
			'[Exam 2 Review](exams/exam2)',
			'- [AIS Chapter 8](ais08-fraud/index): Fraud',
			'[Exam 3 Review](./exams/exam3/index)',
			'See [Exam 2 Review](exams/exam2) again.',
			'[Final](/pages/course_ais/exams/final)',
			'[Other course](/pages/course_dv/exams/exam1)',
			'<!-- [Hidden](exams/exam9) -->',
		].join('\n');
		assert.deepStrictEqual(extractHubExams(md, 'course_ais'), [
			{ slug: 'course_ais/exams/exam2', title: 'Exam 2 Review' },
			{ slug: 'course_ais/exams/exam3', title: 'Exam 3 Review' },
			{ slug: 'course_ais/exams/final', title: 'Final' },
		]);
	});

	test('no exams, no links', () => {
		assert.deepStrictEqual(extractHubExams('# Course\n[Ch 1](ais01/index)', 'course_ais'), []);
		assert.deepStrictEqual(extractHubExams(undefined, 'course_ais'), []);
	});

	test('shortExamTitle drops a trailing "Review"', () => {
		assert.strictEqual(shortExamTitle('Exam 2 Review'), 'Exam 2');
		assert.strictEqual(shortExamTitle('Final exam'), 'Final exam');
	});
});
