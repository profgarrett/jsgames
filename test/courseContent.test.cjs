const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	splitQuestionCode,
	extractQuizQuestions,
	findQuestionLines,
	questionCodePrefix,
	formatQuestionCode,
	termItemId,
	parseWeekDate,
	parseCourseHub,
	currentWeekIndex,
	extractExamChapterFolders,
} = require('../src/shared/courseContent.ts');

describe('question codes', () => {
	test('splits a trailing {code} off a question line', () => {
		assert.deepStrictEqual(
			splitQuestionCode('What is a botnet? {ais09-fraud-techniques-q002}'),
			{ text: 'What is a botnet?', code: 'ais09-fraud-techniques-q002' });
	});

	test('leaves a line without a code alone', () => {
		assert.deepStrictEqual(splitQuestionCode('What is a botnet?'), { text: 'What is a botnet?' });
	});

	test('does not treat other braces as a code', () => {
		assert.deepStrictEqual(splitQuestionCode('Which set is {1, 2}?'), { text: 'Which set is {1, 2}?' });
	});

	test('prefix is the lesson folder for an index page, folder-file otherwise', () => {
		assert.strictEqual(questionCodePrefix('course_ais/ais09-fraud-techniques/index'), 'ais09-fraud-techniques');
		assert.strictEqual(questionCodePrefix('course_ais/ais09-fraud-techniques/index.md'), 'ais09-fraud-techniques');
		assert.strictEqual(questionCodePrefix('course_dv/index'), 'course_dv');
		assert.strictEqual(questionCodePrefix('course_ais/exams/exam2'), 'exams-exam2');
	});

	test('formats codes with three digits', () => {
		assert.strictEqual(formatQuestionCode('dv01-eda', 7), 'dv01-eda-q007');
		assert.strictEqual(formatQuestionCode('dv01-eda', 1234), 'dv01-eda-q1234');
	});
});

describe('extractQuizQuestions with codes', () => {
	const MD = [
		'# Page',
		'',
		'## Practice Questions',
		'',
		'1. Who first introduced EDA? {dv01-eda-q001}',
		'   - John Tukey',
		'   - Edward Tufte',
		'1. A question with no code',
		'   - Right',
		'   - Wrong',
	].join('\n');

	test('strips the code from the prompt and returns it', () => {
		const questions = extractQuizQuestions(MD, 'course_dv/dv01-eda/index');
		assert.strictEqual(questions[0].prompt, 'Who first introduced EDA?');
		assert.strictEqual(questions[0].code, 'dv01-eda-q001');
		assert.strictEqual(questions[0].page, 'course_dv/dv01-eda/index');
		assert.strictEqual(questions[1].code, undefined);
	});

	test('findQuestionLines reports every question line, with codes and bad codes', () => {
		const lines = findQuestionLines(MD + '\n1. Bad code here {not a code}\n   - a\n   - b');
		assert.strictEqual(lines.length, 3);
		assert.strictEqual(lines[0].lineIndex, 4);
		assert.strictEqual(lines[0].code, 'dv01-eda-q001');
		assert.strictEqual(lines[1].code, undefined);
		assert.strictEqual(lines[1].badCode, undefined);
		assert.strictEqual(lines[2].badCode, 'not a code');
	});

	test('findQuestionLines ignores numbered lists outside the section', () => {
		assert.strictEqual(findQuestionLines('# T\n\n1. Not a question\n2. Nor this').length, 0);
	});
});

describe('termItemId', () => {
	test('is the chapter folder plus the lower-cased term', () => {
		assert.strictEqual(termItemId('ais09-fraud-techniques', 'Bot  herder'), 'term:ais09-fraud-techniques:bot herder');
	});
});

describe('course hubs', () => {
	const HUB = [
		'# Accounting Information Systems Textbook',
		'',
		'## Module 1: Excel Core Skills',
		'',
		'### Week 1 - August 17, 2026',
		'',
		'Course Introduction',
		'',
		'### Week 2 - August 24, 2026',
		'',
		'- [file00](file00-setup/index): Set up your computer',
		'- [Okta](/pages/course_ais/okta/index): Okta',
		'- [Other course](/pages/course_dv/dv01-eda/index)',
		'- [Outside](https://example.com/)',
		'<!-- - [excel08](excel08-charts2/index): Charts Part 2 -->',
		'',
		'## Module 3: Controls and Fraud',
		'',
		'### Week 10 - October 19, 2026',
		'',
		'[Exam 2 Review](exams/exam2)',
		'',
		'- [AIS Chapter 9](ais09-fraud-techniques/index): Computer Fraud and Abuse Techniques',
		'- [AIS Chapter 9 again](ais09-fraud-techniques/index)',
	].join('\n');

	test('reads weeks with their dates', () => {
		const hub = parseCourseHub(HUB, 'course_ais');
		assert.strictEqual(hub.title, 'Accounting Information Systems Textbook');
		assert.deepStrictEqual(hub.weeks.map((w) => [w.label, w.date, w.module]), [
			['Week 1', '2026-08-17', 'Module 1: Excel Core Skills'],
			['Week 2', '2026-08-24', 'Module 1: Excel Core Skills'],
			['Week 10', '2026-10-19', 'Module 3: Controls and Fraud'],
		]);
	});

	test('reads chapter links in the same course only, once each', () => {
		const hub = parseCourseHub(HUB, 'course_ais');
		assert.deepStrictEqual(hub.chapters.map((c) => c.folder), ['file00-setup', 'okta', 'ais09-fraud-techniques']);
		const ais09 = hub.chapters[2];
		assert.strictEqual(ais09.slug, 'course_ais/ais09-fraud-techniques/index');
		assert.strictEqual(ais09.title, 'Computer Fraud and Abuse Techniques');
		assert.strictEqual(ais09.week, 'Week 10');
		assert.strictEqual(ais09.weekIndex, 2);
		assert.strictEqual(ais09.weekDate, '2026-10-19');
	});

	test('parses week dates in several spellings', () => {
		assert.strictEqual(parseWeekDate('Week 3 - August 31, 2026'), '2026-08-31');
		assert.strictEqual(parseWeekDate('Week 3 (Aug. 31, 2026)'), '2026-08-31');
		assert.strictEqual(parseWeekDate('Week 3 - 8/31/2026'), '2026-08-31');
		assert.strictEqual(parseWeekDate('Week 3'), null);
	});

	test('current week is the last dated week on or before today', () => {
		const weeks = parseCourseHub(HUB, 'course_ais').weeks;
		assert.strictEqual(currentWeekIndex(weeks, '2026-08-01'), 0); // before the first week
		assert.strictEqual(currentWeekIndex(weeks, '2026-08-24'), 1);
		assert.strictEqual(currentWeekIndex(weeks, '2026-09-30'), 1);
		assert.strictEqual(currentWeekIndex(weeks, '2026-12-01'), 2);
		assert.strictEqual(currentWeekIndex([], '2026-12-01'), -1);
	});
});

describe('exam pages', () => {
	test('lists the lesson folders an exam pulls in', () => {
		const md = '# Exam 2 Review\n\n{{ais01-overview}}\n\n{{course_ais/ais02-erp}}\n\n{{course_dv/dv01-eda}}\n\n{{ais01-overview}}';
		assert.deepStrictEqual(extractExamChapterFolders(md, 'course_ais'), ['ais01-overview', 'ais02-erp']);
	});
});
