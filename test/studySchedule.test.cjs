const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	REVIEW_STEPS_DAYS,
	applyAnswer,
	recomputeItemState,
	isDue,
	isOverdue,
	isStrong,
	isStubborn,
	studyDay,
	addDays,
	weekStartDay,
} = require('../src/shared/studySchedule.ts');

describe('days', () => {
	test('study days are Eastern calendar days', () => {
		// 03:00 UTC on Nov 24 is still Nov 23 in New York.
		assert.strictEqual(studyDay(new Date('2026-11-24T03:00:00Z')), '2026-11-23');
		assert.strictEqual(studyDay(new Date('2026-11-24T06:00:00Z')), '2026-11-24');
	});

	test('adds days across months and years', () => {
		assert.strictEqual(addDays('2026-12-30', 3), '2027-01-02');
		assert.strictEqual(addDays('2026-03-01', -1), '2026-02-28');
	});

	test('weekly reviews are keyed by Monday', () => {
		assert.strictEqual(weekStartDay('2026-11-23'), '2026-11-23'); // Monday
		assert.strictEqual(weekStartDay('2026-11-29'), '2026-11-23'); // Sunday
		assert.strictEqual(weekStartDay('2026-11-24'), '2026-11-23');
	});
});

describe('applyAnswer', () => {
	test('a first answer enters the schedule at 1 day, right or wrong', () => {
		const right = applyAnswer(null, true, '2026-11-23');
		assert.deepStrictEqual(right, { step: 0, due_day: '2026-11-24', miss_count: 0, correct_count: 1, answer_count: 1, first_correct: true });
		const wrong = applyAnswer(null, false, '2026-11-23');
		assert.strictEqual(wrong.due_day, '2026-11-24');
		assert.strictEqual(wrong.miss_count, 1);
		assert.strictEqual(wrong.first_correct, false);
	});

	test('correct answers on due days walk 1, 3, 7, 14, then 30 days, and stay at 30', () => {
		let day = '2026-09-01';
		let state = applyAnswer(null, true, day);
		const gaps = [];
		for (let i = 0; i < 6; i++) {
			const due = state.due_day;
			gaps.push((Date.parse(due) - Date.parse(day)) / 86400000);
			day = due;
			state = applyAnswer(state, true, day);
		}
		assert.deepStrictEqual(gaps, [1, 3, 7, 14, 30, 30]);
		assert.strictEqual(state.step, REVIEW_STEPS_DAYS.length - 1);
	});

	test('a correct answer before the item is due is logged but does not advance it', () => {
		const first = applyAnswer(null, true, '2026-11-23');
		const again = applyAnswer(first, true, '2026-11-23');
		assert.strictEqual(again.step, first.step);
		assert.strictEqual(again.due_day, first.due_day);
		assert.strictEqual(again.correct_count, 2);
		assert.strictEqual(again.answer_count, 2);
	});

	test('an overdue item advances one step when answered correctly', () => {
		const state = { step: 1, due_day: '2026-11-01', miss_count: 0, correct_count: 2, answer_count: 2, first_correct: true };
		const next = applyAnswer(state, true, '2026-11-23');
		assert.strictEqual(next.step, 2);
		assert.strictEqual(next.due_day, '2026-11-30');
	});

	test('a miss always goes back to 1 day, even when not due', () => {
		const state = { step: 3, due_day: '2026-12-20', miss_count: 1, correct_count: 5, answer_count: 6, first_correct: true };
		const next = applyAnswer(state, false, '2026-11-23');
		assert.strictEqual(next.step, 0);
		assert.strictEqual(next.due_day, '2026-11-24');
		assert.strictEqual(next.miss_count, 2);
		assert.strictEqual(next.first_correct, true);
	});

	test('does not change the state it was given', () => {
		const state = { step: 1, due_day: '2026-11-01', miss_count: 0, correct_count: 1, answer_count: 1, first_correct: true };
		const copy = { ...state };
		applyAnswer(state, false, '2026-11-23');
		assert.deepStrictEqual(state, copy);
	});
});

describe('state checks', () => {
	const state = (step, due_day, miss_count = 0) => ({ step, due_day, miss_count, correct_count: 1, answer_count: 1, first_correct: true });

	test('due includes today; overdue does not', () => {
		assert.strictEqual(isDue(state(0, '2026-11-23'), '2026-11-23'), true);
		assert.strictEqual(isOverdue(state(0, '2026-11-23'), '2026-11-23'), false);
		assert.strictEqual(isOverdue(state(0, '2026-11-22'), '2026-11-23'), true);
		assert.strictEqual(isDue(null, '2026-11-23'), false);
	});

	test('strong means the 7-day step reached and not overdue', () => {
		assert.strictEqual(isStrong(state(2, '2026-11-30'), '2026-11-23'), true);
		assert.strictEqual(isStrong(state(2, '2026-11-23'), '2026-11-23'), true);
		assert.strictEqual(isStrong(state(2, '2026-11-22'), '2026-11-23'), false);
		assert.strictEqual(isStrong(state(1, '2026-11-30'), '2026-11-23'), false);
	});

	test('stubborn after four misses', () => {
		assert.strictEqual(isStubborn(state(0, '2026-11-24', 3)), false);
		assert.strictEqual(isStubborn(state(0, '2026-11-24', 4)), true);
	});
});

describe('recomputeItemState', () => {
	test('replays answers in order', () => {
		const state = recomputeItemState([
			{ correct: false, day: '2026-10-01' },
			{ correct: true, day: '2026-10-02' },
			{ correct: true, day: '2026-10-05' },
		]);
		assert.strictEqual(state.first_correct, false);
		assert.strictEqual(state.miss_count, 1);
		assert.strictEqual(state.step, 2);
		assert.strictEqual(state.due_day, '2026-10-12');
	});

	test('no answers, no state', () => {
		assert.strictEqual(recomputeItemState([]), null);
	});
});
