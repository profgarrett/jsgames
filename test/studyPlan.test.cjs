const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	selectSessionItems,
	buildStudyQuestion,
	checkAnswer,
	summarizeDashboard,
	summarizeLevel,
	summarizeWeeklyReviews,
	estimateMinutes,
	SET_SIZE,
	DAILY_CAP,
} = require('../src/shared/studyPlan.ts');

// A small course: week 0 (two chapters), week 1 (one chapter, the current week).
const term = (folder, name, definition) => ({
	id: `term:${folder}:${name.toLowerCase()}`, kind: 'term', course: 'course_x', folder,
	chapterSlug: `course_x/${folder}/index`, term: name, definition,
});
const question = (folder, n, answers) => ({
	id: `${folder}-q00${n}`, kind: 'question', course: 'course_x', folder,
	chapterSlug: `course_x/${folder}/index`, prompt: `Question ${n} in ${folder}?`, answers,
});

const makeIndex = (extraTerms = 0) => {
	const items = {};
	const chapters = [];
	const addChapter = (folder, weekIndex, terms, questions) => {
		for (const t of terms) items[t.id] = t;
		for (const q of questions) items[q.id] = q;
		chapters.push({
			slug: `course_x/${folder}/index`, folder, title: folder.toUpperCase(), module: 'Module 1',
			week: `Week ${weekIndex + 1}`, weekIndex, weekDate: null,
			termIds: terms.map((t) => t.id), questionIds: questions.map((q) => q.id),
		});
	};
	const many = Array.from({ length: extraTerms }, (_, i) => term('c3', `Extra ${i}`, `Extra definition ${i}`));
	addChapter('c1', 0, [term('c1', 'Alpha', 'First letter'), term('c1', 'Beta', 'Second letter')], [question('c1', 1, ['Right', 'Wrong', 'Also wrong'])]);
	addChapter('c2', 0, [term('c2', 'Gamma', 'Third letter')], []);
	addChapter('c3', 1, [term('c3', 'Delta', 'Fourth letter'), ...many], [question('c3', 1, ['Yes', 'No'])]);
	return {
		course: 'course_x', title: 'Course X',
		weeks: [{ label: 'Week 1', module: 'Module 1', index: 0, date: null }, { label: 'Week 2', module: 'Module 1', index: 1, date: null }],
		chapters, items,
		exams: [{ slug: 'course_x/exams/exam1', title: 'Exam 1 Review', folders: ['c1', 'c2'] }],
	};
};

const st = (over = {}) => ({ step: 0, due_day: '2026-11-24', miss_count: 0, correct_count: 1, answer_count: 1, first_correct: true, ...over });
const TODAY = '2026-11-23';
const noShuffle = () => 0.999999;

describe('selectSessionItems', () => {
	test('a level asks the chapter items not yet answered correctly', () => {
		const index = makeIndex();
		const states = new Map([['term:c1:alpha', st()]]);
		const sel = selectSessionItems('level1', { index, states, today: TODAY, weekIndex: 1, chapter: 'c1' });
		assert.deepStrictEqual(sel.ids, ['term:c1:beta']);
		assert.strictEqual(sel.total, 1);
		assert.strictEqual(sel.practiceAll, false);
	});

	test('a completed level offers the whole chapter again as practice', () => {
		const index = makeIndex();
		const states = new Map([['term:c1:alpha', st()], ['term:c1:beta', st()]]);
		const sel = selectSessionItems('level1', { index, states, today: TODAY, weekIndex: 1, chapter: 'c1' });
		assert.strictEqual(sel.ids.length, 2);
		assert.strictEqual(sel.practiceAll, true);
	});

	test('a missed item still counts as not yet correct', () => {
		const index = makeIndex();
		const states = new Map([['c1-q001', st({ correct_count: 0, miss_count: 1, first_correct: false })]]);
		const sel = selectSessionItems('level2', { index, states, today: TODAY, weekIndex: 1, chapter: 'c1' });
		assert.deepStrictEqual(sel.ids, ['c1-q001']);
	});

	test('levels come in sets', () => {
		const index = makeIndex(40);
		const sel = selectSessionItems('level1', { index, states: new Map(), today: TODAY, weekIndex: 1, chapter: 'c3' });
		assert.strictEqual(sel.ids.length, SET_SIZE);
		assert.strictEqual(sel.total, 41);
	});

	test('an unknown chapter gives an empty session', () => {
		const sel = selectSessionItems('level1', { index: makeIndex(), states: new Map(), today: TODAY, weekIndex: 1, chapter: 'nope' });
		assert.deepStrictEqual(sel, { ids: [], total: 0, practiceAll: false });
	});

	test('the daily review holds terms and questions due today, most overdue first', () => {
		const index = makeIndex();
		const states = new Map([
			['term:c1:alpha', st({ due_day: '2026-11-23' })],
			['c1-q001', st({ due_day: '2026-11-01' })],
			['term:c1:beta', st({ due_day: '2026-11-25' })],
		]);
		const sel = selectSessionItems('daily', { index, states, today: TODAY, weekIndex: 1 });
		assert.deepStrictEqual(sel.ids, ['c1-q001', 'term:c1:alpha']);
	});

	test('the daily review is capped', () => {
		const index = makeIndex(80);
		const states = new Map(Object.keys(index.items).map((id) => [id, st({ due_day: '2026-11-20' })]));
		const sel = selectSessionItems('daily', { index, states, today: TODAY, weekIndex: 1 });
		assert.strictEqual(sel.ids.length, DAILY_CAP);
		assert.strictEqual(sel.total, Object.keys(index.items).length);
	});

	test('old term review: due terms from earlier weeks only, no questions', () => {
		const index = makeIndex();
		const states = new Map([
			['term:c1:alpha', st({ due_day: '2026-11-20' })],
			['term:c2:gamma', st({ due_day: '2026-11-30' })],
			['term:c3:delta', st({ due_day: '2026-11-20' })], // this week's chapter
			['c1-q001', st({ due_day: '2026-11-20' })], // a question
		]);
		const sel = selectSessionItems('old_terms', { index, states, today: TODAY, weekIndex: 1 });
		assert.deepStrictEqual(sel.ids, ['term:c1:alpha']);
	});

	test('new term refreshing: this week\'s terms plus earlier terms not yet learned', () => {
		const index = makeIndex();
		const states = new Map([
			['term:c1:alpha', st()], // learned
			['term:c1:beta', st({ correct_count: 0, miss_count: 2 })], // missed, never right
			['term:c3:delta', st()], // this week, learned -- still refreshed
		]);
		const sel = selectSessionItems('new_terms', { index, states, today: TODAY, weekIndex: 1 });
		assert.deepStrictEqual(sel.ids, ['term:c3:delta', 'term:c1:beta', 'term:c2:gamma']);
	});

	test('new term refreshing skips what this week\'s refresh already covered', () => {
		const index = makeIndex();
		const sel = selectSessionItems('new_terms', {
			index, states: new Map(), today: TODAY, weekIndex: 1,
			refreshedThisWeek: new Set(['term:c3:delta', 'term:c1:alpha']),
		});
		assert.deepStrictEqual(sel.ids, ['term:c1:beta', 'term:c2:gamma']);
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

	test('a term asked for its definition offers definitions', () => {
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
	test('level status and first-try counts', () => {
		const states = new Map([['a', st()], ['b', st({ correct_count: 0, first_correct: false })]]);
		assert.deepStrictEqual(summarizeLevel(['a', 'b', 'c'], states),
			{ total: 3, done: 1, answered: 2, firstTryCorrect: 1, status: 'in_progress' });
		assert.strictEqual(summarizeLevel([], states).status, 'none');
		assert.strictEqual(summarizeLevel(['c'], states).status, 'not_started');
		assert.strictEqual(summarizeLevel(['a'], states).status, 'complete');
	});

	test('the dashboard: review counts, next step, strength, weak spots, exam readiness', () => {
		const index = makeIndex();
		const states = new Map([
			['term:c1:alpha', st({ step: 2, due_day: '2026-11-30' })], // strong
			['term:c1:beta', st({ due_day: '2026-11-20', miss_count: 5, correct_count: 1 })], // due, stubborn
			['c1-q001', st({ due_day: '2026-11-23', miss_count: 1 })], // due today
		]);
		const d = summarizeDashboard({ index, states, today: TODAY, weekIndex: 1, readingSecondsByFolder: new Map([['c1', 600]]) });

		assert.strictEqual(d.review.daily, 2);
		assert.strictEqual(d.review.oldTerms, 1); // beta
		assert.strictEqual(d.review.newTerms, 2); // delta (this week) + gamma (never answered)
		assert.deepStrictEqual(d.nextStep, { kind: 'level1', chapter: 'c3', chapterTitle: 'C3', label: 'C3: definitions' });

		const c1 = d.chapters.find((c) => c.folder === 'c1');
		assert.strictEqual(c1.definitions.status, 'complete');
		assert.strictEqual(c1.strength, 1 / 3);
		assert.strictEqual(c1.readingMinutes, 10);
		assert.strictEqual(d.chapters.find((c) => c.folder === 'c3').isCurrentWeek, true);

		assert.deepStrictEqual(d.weakSpots.map((w) => [w.item_id, w.stubborn]), [['term:c1:beta', true], ['c1-q001', false]]);
		assert.strictEqual(d.examReadiness[0].items, 4);
		assert.strictEqual(d.examReadiness[0].strength, 1 / 4);
		assert.strictEqual(d.weekLabel, 'Week 2');
	});

	test('next step falls back to the daily review when this week is done', () => {
		const index = makeIndex();
		const states = new Map([
			['term:c3:delta', st()], ['c3-q001', st()],
			['term:c1:alpha', st({ due_day: '2026-11-01' })],
		]);
		const d = summarizeDashboard({ index, states, today: TODAY, weekIndex: 1 });
		assert.strictEqual(d.nextStep.kind, 'daily');
	});

	test('weekly review history groups by week and review, newest first', () => {
		const rows = [
			{ review_week: '2026-11-16', setting: 'new_terms', item_id: 'a', correct: 1, first_try: 1 },
			{ review_week: '2026-11-16', setting: 'new_terms', item_id: 'b', correct: 0, first_try: 1 },
			{ review_week: '2026-11-16', setting: 'new_terms', item_id: 'b', correct: 1, first_try: 0 },
			{ review_week: '2026-11-23', setting: 'old_terms', item_id: 'a', correct: 1, first_try: 1 },
		];
		assert.deepStrictEqual(summarizeWeeklyReviews(rows), [
			{ week: '2026-11-23', setting: 'old_terms', answered: 1, firstTryCorrect: 1, firstTryTotal: 1 },
			{ week: '2026-11-16', setting: 'new_terms', answered: 2, firstTryCorrect: 1, firstTryTotal: 2 },
		]);
	});

	test('time estimates', () => {
		assert.strictEqual(estimateMinutes(0), 0);
		assert.strictEqual(estimateMinutes(1), 1);
		assert.strictEqual(estimateMinutes(60), 15);
	});
});
