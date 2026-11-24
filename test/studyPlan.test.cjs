const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	selectLevelItems,
	buildStudyQuestion,
	checkAnswer,
	summarizeDashboard,
	summarizeElement,
	reviewOptions,
	estimateMinutes,
} = require('../src/shared/studyPlan.ts');

// A small course: c1 (two terms, one question), c2 (one term), c3 (one term, one question).
const term = (folder, name, definition) => ({
	id: `term:${folder}:${name.toLowerCase()}`, kind: 'term', course: 'course_x', folder,
	chapterSlug: `course_x/${folder}/index`, term: name, definition,
});
const question = (folder, n, answers) => ({
	id: `${folder}-q00${n}`, kind: 'question', course: 'course_x', folder,
	chapterSlug: `course_x/${folder}/index`, prompt: `Question ${n} in ${folder}?`, answers,
});

const makeIndex = () => {
	const items = {};
	const chapters = [];
	const addChapter = (folder, module, terms, questions) => {
		for (const t of terms) items[t.id] = t;
		for (const q of questions) items[q.id] = q;
		chapters.push({
			slug: `course_x/${folder}/index`, folder, title: folder.toUpperCase(), module,
			week: '', weekIndex: -1, weekDate: null,
			termIds: terms.map((t) => t.id), questionIds: questions.map((q) => q.id),
		});
	};
	addChapter('c1', 'Module 1', [term('c1', 'Alpha', 'First letter'), term('c1', 'Beta', 'Second letter')], [question('c1', 1, ['Right', 'Wrong', 'Also wrong'])]);
	addChapter('c2', 'Module 1', [term('c2', 'Gamma', 'Third letter')], []);
	addChapter('c3', 'Module 2', [term('c3', 'Delta', 'Fourth letter')], [question('c3', 1, ['Yes', 'No'])]);
	return {
		course: 'course_x', title: 'Course X', chapters, items,
		exams: [{ slug: 'course_x/exams/exam1', title: 'Exam 1 Review', folders: ['c1', 'c2'] }],
	};
};

const st = (over = {}) => ({ step: 0, due_day: '2026-11-24', miss_count: 0, correct_count: 1, answer_count: 1, first_correct: true, ...over });
const TODAY = '2026-11-23';
const noShuffle = () => 0.999999;
// Stored datetimes (UTC) at noon Eastern, `days` before TODAY.
const daysAgo = (days) => {
	const d = new Date(Date.UTC(2026, 10, 23 - days, 17, 0, 0));
	return d.toISOString().slice(0, 19).replace('T', ' ');
};

describe('selectLevelItems', () => {
	const index = makeIndex();
	const c1 = index.chapters[0];

	test('a level never started asks every item, all at once', () => {
		const sel = selectLevelItems(c1, 'level1', undefined, new Map(), TODAY, noShuffle);
		assert.deepStrictEqual(sel.ids.slice().sort(), ['term:c1:alpha', 'term:c1:beta']);
		assert.strictEqual(sel.total, 2);
		assert.strictEqual(sel.practiceAll, false);
	});

	test('a pass in progress asks only what it still needs', () => {
		const mark = { completedAt: null, passStartedAt: daysAgo(2) };
		const last = new Map([['term:c1:alpha', daysAgo(1)], ['term:c1:beta', daysAgo(5)]]); // beta: before this pass
		const sel = selectLevelItems(c1, 'level1', mark, last, TODAY, noShuffle);
		assert.deepStrictEqual(sel.ids, ['term:c1:beta']);
	});

	test('a pass left for three weeks lapses: everything again', () => {
		const mark = { completedAt: null, passStartedAt: daysAgo(21) };
		const last = new Map([['term:c1:alpha', daysAgo(20)]]);
		assert.strictEqual(selectLevelItems(c1, 'level1', mark, last, TODAY, noShuffle).ids.length, 2);
	});

	test('a finished level is offered again in full, as practice', () => {
		const mark = { completedAt: daysAgo(3), passStartedAt: null };
		const sel = selectLevelItems(c1, 'level2', mark, new Map(), TODAY, noShuffle);
		assert.deepStrictEqual(sel.ids, ['c1-q001']);
		assert.strictEqual(sel.practiceAll, true);
	});

	test('a level finished 3+ weeks ago (black) is a full redo, not practice', () => {
		const mark = { completedAt: daysAgo(21), passStartedAt: null };
		const sel = selectLevelItems(c1, 'level1', mark, new Map(), TODAY, noShuffle);
		assert.strictEqual(sel.ids.length, 2);
		assert.strictEqual(sel.practiceAll, false);
	});
});

describe('buildStudyQuestion', () => {
	test('a practice question offers its authored answers, the first being right', () => {
		const index = makeIndex();
		const q = buildStudyQuestion(index.items['c1-q001'], index);
		assert.strictEqual(q.answer, 'Right');
		assert.deepStrictEqual(q.options.slice().sort(), ['Also wrong', 'Right', 'Wrong']);
		assert.strictEqual(q.prompt, 'Question 1 in c1?');
	});

	test('a term asked for its term shows the definition and offers terms', () => {
		const index = makeIndex();
		const q = buildStudyQuestion(index.items['term:c1:alpha'], index, Math.random, 'term');
		assert.strictEqual(q.prompt, 'First letter');
		assert.strictEqual(q.answer, 'Alpha');
		assert.ok(q.options.includes('Alpha'));
		assert.ok(q.options.includes('Beta'), 'same-chapter term used first');
		assert.strictEqual(q.options.length, 4, 'topped up from other chapters');
		assert.strictEqual(new Set(q.options).size, q.options.length);
	});

	test('by default a term shows its definition and offers four terms', () => {
		const index = makeIndex();
		for (let i = 0; i < 20; i++) {
			const q = buildStudyQuestion(index.items['term:c3:delta'], index);
			assert.strictEqual(q.direction, 'term');
			assert.strictEqual(q.prompt, 'Fourth letter');
			assert.strictEqual(q.answer, 'Delta');
			assert.strictEqual(q.options.length, 4);
			assert.ok(q.options.every((o) => ['Alpha', 'Beta', 'Gamma', 'Delta'].includes(o)));
		}
	});

	test('a term asked for its definition (live quizzes only) offers definitions', () => {
		const index = makeIndex();
		const q = buildStudyQuestion(index.items['term:c2:gamma'], index, noShuffle, 'definition');
		assert.strictEqual(q.prompt, 'Gamma');
		assert.strictEqual(q.answer, 'Third letter');
		assert.ok(q.options.every((o) => /letter$/.test(o)));
	});
});

describe('checkAnswer', () => {
	const index = makeIndex();
	test('questions: only the first authored answer is right', () => {
		assert.strictEqual(checkAnswer(index.items['c1-q001'], 'Right'), true);
		assert.strictEqual(checkAnswer(index.items['c1-q001'], 'Wrong'), false);
		assert.strictEqual(checkAnswer(index.items['c1-q001'], ''), false);
	});
	test('terms: depends on which way round they were asked', () => {
		const alpha = index.items['term:c1:alpha'];
		assert.strictEqual(checkAnswer(alpha, 'Alpha', 'term'), true);
		assert.strictEqual(checkAnswer(alpha, 'First letter', 'definition'), true);
		assert.strictEqual(checkAnswer(alpha, 'First letter', 'term'), false);
	});
});

describe('summaries', () => {
	const key = (folder, element) => `${folder}|${element}`;

	test('an element: mark, pass progress, dates and first-try counts', () => {
		const index = makeIndex();
		const c1 = index.chapters[0];
		const marks = new Map([
			[key('c1', 'terms'), { completedAt: daysAgo(8), passStartedAt: null }],
			[key('c1', 'questions'), { completedAt: null, passStartedAt: daysAgo(1) }],
		]);
		const input = { index, today: TODAY, marks, lastCorrectAt: new Map() };
		const states = new Map([['term:c1:alpha', st()], ['term:c1:beta', st({ first_correct: false })]]);

		const terms = summarizeElement(c1, 'terms', input, states);
		assert.strictEqual(terms.mark, 'light');
		assert.strictEqual(terms.done, 2);
		assert.strictEqual(terms.completedDay, '2026-11-15');
		assert.deepStrictEqual(terms.nextChange, { day: '2026-11-29', mark: 'red' });
		assert.strictEqual(terms.answered, 2);
		assert.strictEqual(terms.firstTryCorrect, 1);

		const questions = summarizeElement(c1, 'questions', input);
		assert.strictEqual(questions.mark, 'none');
		assert.strictEqual(questions.done, 0); // pass running, nothing right yet
		assert.strictEqual(questions.total, 1);

		assert.strictEqual(summarizeElement(index.chapters[1], 'questions', input).total, 0);
	});

	test('the dashboard: marks, review count, next step, weak spots, exam readiness', () => {
		const index = makeIndex();
		const marks = new Map([
			[key('c1', 'terms'), { completedAt: daysAgo(2), passStartedAt: null }], // green
			[key('c1', 'questions'), { completedAt: daysAgo(15), passStartedAt: null }], // red
			[key('c2', 'terms'), { completedAt: daysAgo(30), passStartedAt: null }], // expired
			[key('c3', 'terms'), { completedAt: daysAgo(7), passStartedAt: null }], // light
		]);
		const states = new Map([
			['term:c1:beta', st({ miss_count: 5 })],
			['c1-q001', st({ miss_count: 1 })],
		]);
		const d = summarizeDashboard({ index, states, today: TODAY, marks, lastCorrectAt: new Map(), readingSecondsByFolder: new Map([['c1', 600]]) });

		assert.deepStrictEqual(d.chapters.map((c) => [c.definitions.mark, c.questions.mark]),
			[['green', 'red'], ['expired', 'none'], ['light', 'none']]);
		assert.strictEqual(d.reviewCount, 2);
		assert.deepStrictEqual(d.nextStep, { kind: 'review', label: 'Review' });
		assert.strictEqual(d.chapters[0].readingMinutes, 10);
		assert.deepStrictEqual(d.weakSpots.map((w) => [w.item_id, w.stubborn]), [['term:c1:beta', true], ['c1-q001', false]]);
		// Exam 1 covers c1 (terms green, questions red) and c2 (terms black): 1 of 3 ready.
		assert.strictEqual(d.examReadiness[0].elements, 3);
		assert.strictEqual(d.examReadiness[0].ready, 1 / 3);
	});

	test('with nothing to review, the next step is the first level not finished', () => {
		const index = makeIndex();
		const marks = new Map([[key('c1', 'terms'), { completedAt: daysAgo(1), passStartedAt: null }]]);
		const d = summarizeDashboard({ index, states: new Map(), today: TODAY, marks, lastCorrectAt: new Map() });
		assert.strictEqual(d.reviewCount, 0);
		assert.deepStrictEqual(d.nextStep, { kind: 'level2', chapter: 'c1', chapterTitle: 'C1', label: 'C1: multiple choice' });
	});

	test('review options: light green and red elements, with their size', () => {
		const index = makeIndex();
		const marks = new Map([
			[key('c1', 'terms'), { completedAt: daysAgo(9), passStartedAt: null }],
			[key('c1', 'questions'), { completedAt: daysAgo(3), passStartedAt: null }],
			[key('c3', 'terms'), { completedAt: daysAgo(16), passStartedAt: null }],
		]);
		const options = reviewOptions({ index, today: TODAY, marks, lastCorrectAt: new Map() }, new Set(['term:c1:beta']));
		assert.deepStrictEqual(options.map((o) => [o.folder, o.element, o.mark, o.items, o.missed]),
			[['c1', 'terms', 'light', 2, 1], ['c3', 'terms', 'red', 1, 0]]);
		assert.strictEqual(options[0].completedDay, '2026-11-14');
		assert.strictEqual(options[0].module, 'Module 1');
	});

	test('time estimates', () => {
		assert.strictEqual(estimateMinutes(0), 0);
		assert.strictEqual(estimateMinutes(1), 1);
		assert.strictEqual(estimateMinutes(60), 15);
	});
});
