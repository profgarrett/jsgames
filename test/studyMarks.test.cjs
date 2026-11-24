const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	markOf, isFinished, needsReview, nextMarkChange, activePassStart, passDoneItems, replayLevelPasses,
	missedLastTime, reviewSize, selectReviewItems, storedDay, daysBetween, elementOfLevel, levelOfElement, elementOfItem,
} = require('../src/shared/studyMarks.ts');

const TODAY = '2026-11-23';
// A stored datetime (UTC) at noon Eastern, `days` before TODAY.
const daysAgo = (days, hour = 17) => new Date(Date.UTC(2026, 10, 23 - days, hour, 0, 0)).toISOString().slice(0, 19).replace('T', ' ');

describe('marks', () => {
	test('days are Eastern calendar days', () => {
		assert.strictEqual(storedDay('2026-11-24 03:00:00'), '2026-11-23'); // 10pm the evening before, in New York
		assert.strictEqual(daysBetween('2026-11-01', '2026-11-23'), 22);
		assert.strictEqual(daysBetween('2026-12-31', '2027-01-01'), 1);
	});

	test('green for a week, light green the next, red the next, then black', () => {
		const at = (days) => markOf(daysAgo(days), TODAY);
		assert.strictEqual(markOf(null, TODAY), 'none');
		assert.strictEqual(at(0), 'green');
		assert.strictEqual(at(6), 'green');
		assert.strictEqual(at(7), 'light');
		assert.strictEqual(at(13), 'light');
		assert.strictEqual(at(14), 'red');
		assert.strictEqual(at(20), 'red');
		assert.strictEqual(at(21), 'expired');
		assert.strictEqual(at(90), 'expired');
	});

	test('which marks count as finished, and which go into a review', () => {
		assert.deepStrictEqual(['none', 'green', 'light', 'red', 'expired'].map(isFinished), [false, true, true, true, false]);
		assert.deepStrictEqual(['none', 'green', 'light', 'red', 'expired'].map(needsReview), [false, false, true, true, false]);
	});

	test('when a mark changes next', () => {
		assert.deepStrictEqual(nextMarkChange(daysAgo(2), TODAY), { day: '2026-11-28', mark: 'light' });
		assert.deepStrictEqual(nextMarkChange(daysAgo(7), TODAY), { day: '2026-11-30', mark: 'red' });
		assert.deepStrictEqual(nextMarkChange(daysAgo(20), TODAY), { day: '2026-11-24', mark: 'expired' });
		assert.strictEqual(nextMarkChange(daysAgo(21), TODAY), null);
		assert.strictEqual(nextMarkChange(null, TODAY), null);
	});

	test('levels and elements', () => {
		assert.strictEqual(elementOfLevel('level1'), 'terms');
		assert.strictEqual(elementOfLevel('level2'), 'questions');
		assert.strictEqual(levelOfElement('questions'), 'level2');
		assert.strictEqual(elementOfItem('term'), 'terms');
	});
});

describe('level passes', () => {
	test('a pass lapses after three weeks', () => {
		assert.strictEqual(activePassStart(daysAgo(20), TODAY), daysAgo(20));
		assert.strictEqual(activePassStart(daysAgo(21), TODAY), null);
		assert.strictEqual(activePassStart(null, TODAY), null);
	});

	test('items done since the pass began', () => {
		const last = new Map([['a', daysAgo(1)], ['b', daysAgo(4)]]);
		assert.deepStrictEqual(passDoneItems(['a', 'b', 'c'], last, daysAgo(2)), ['a']);
		assert.deepStrictEqual(passDoneItems(['a', 'b'], last, null), []);
	});

	test('replaying history: finished when every item is right since the pass began', () => {
		const answers = [
			{ item_id: 'a', correct: true, at: daysAgo(10, 15) },
			{ item_id: 'b', correct: false, at: daysAgo(10, 16) },
			{ item_id: 'b', correct: true, at: daysAgo(10, 17) },
		];
		assert.deepStrictEqual(replayLevelPasses(answers, ['a', 'b']), { completedAt: daysAgo(10, 17), passStartedAt: null });
	});

	test('replaying history: an unfinished pass stays open, and a later answer starts a new pass after a finish', () => {
		const answers = [
			{ item_id: 'a', correct: true, at: daysAgo(10, 15) },
			{ item_id: 'b', correct: true, at: daysAgo(10, 16) }, // finished
			{ item_id: 'a', correct: true, at: daysAgo(2) }, // practice pass begins
		];
		assert.deepStrictEqual(replayLevelPasses(answers, ['a', 'b']), { completedAt: daysAgo(10, 16), passStartedAt: daysAgo(2) });
	});

	test('replaying history: work from a lapsed pass does not count', () => {
		const answers = [
			{ item_id: 'a', correct: true, at: daysAgo(40) },
			{ item_id: 'b', correct: true, at: daysAgo(5) }, // 35 days later: a new pass, 'a' must be done again
		];
		assert.deepStrictEqual(replayLevelPasses(answers, ['a', 'b']), { completedAt: null, passStartedAt: daysAgo(5) });
	});

	test('replaying history ignores items no longer in the chapter', () => {
		const answers = [{ item_id: 'gone', correct: true, at: daysAgo(3) }, { item_id: 'a', correct: true, at: daysAgo(2) }];
		assert.deepStrictEqual(replayLevelPasses(answers, ['a']), { completedAt: daysAgo(2), passStartedAt: null });
	});
});

describe('reviews', () => {
	test('missed last time: the latest first try was wrong; retries do not count', () => {
		const rows = [
			{ item_id: 'a', correct: 0, first_try: 1, at: daysAgo(5), idanswer: 1 },
			{ item_id: 'a', correct: 1, first_try: 1, at: daysAgo(1), idanswer: 5 }, // fixed next session
			{ item_id: 'b', correct: 1, first_try: 1, at: daysAgo(5), idanswer: 2 },
			{ item_id: 'b', correct: 0, first_try: 1, at: daysAgo(1), idanswer: 6 }, // missed most recently
			{ item_id: 'c', correct: 0, first_try: 1, at: daysAgo(1), idanswer: 7 },
			{ item_id: 'c', correct: 1, first_try: 0, at: daysAgo(1), idanswer: 8 }, // retry in the same session
		];
		assert.deepStrictEqual(Array.from(missedLastTime(rows)).sort(), ['b', 'c']);
	});

	test('review size: 5 for light green, 10 for red, plus everything missed', () => {
		const ids = Array.from({ length: 20 }, (_, i) => `t${i}`);
		assert.deepStrictEqual(reviewSize(ids, 'light', new Set()), { total: 5, missed: 0 });
		assert.deepStrictEqual(reviewSize(ids, 'red', new Set(['t1', 't2', 'other'])), { total: 12, missed: 2 });
		assert.deepStrictEqual(reviewSize(['a', 'b', 'c'], 'red', new Set(['a'])), { total: 3, missed: 1 });
	});

	test('review items: random picks plus every missed item, one group per element', () => {
		const terms = Array.from({ length: 20 }, (_, i) => `t${i}`);
		const questions = Array.from({ length: 20 }, (_, i) => `q${i}`);
		const groups = selectReviewItems([
			{ folder: 'c1', element: 'terms', mark: 'light', itemIds: terms },
			{ folder: 'c2', element: 'questions', mark: 'red', itemIds: questions },
		], new Set(['t7', 'q3', 'q4']));

		assert.deepStrictEqual(groups.map((g) => [g.folder, g.element, g.ids.length, g.missed]), [['c1', 'terms', 6, 1], ['c2', 'questions', 12, 2]]);
		assert.ok(groups[0].ids.includes('t7'));
		assert.ok(groups[1].ids.includes('q3') && groups[1].ids.includes('q4'));
		assert.ok(groups[0].ids.every((id) => terms.includes(id)));
		assert.strictEqual(new Set(groups[1].ids).size, 12);
	});
});
