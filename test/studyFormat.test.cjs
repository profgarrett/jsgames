const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	formatShare, formatRatio, levelStatusText, levelFirstTryText, sessionUrl, chapterFromSlug, formatReviewWeek,
} = require('../src/app/study/studyFormat.ts');
const { requeueMissed, promptLabel } = require('../src/app/study/StudySessionContainer.tsx');

describe('study formatting', () => {
	test('shares and ratios', () => {
		assert.strictEqual(formatShare(0.625), '63%');
		assert.strictEqual(formatShare(null), '—');
		assert.strictEqual(formatRatio(7, 10), '70%');
		assert.strictEqual(formatRatio(0, 0), '—');
	});

	test('level status text', () => {
		const level = (over) => ({ total: 20, done: 0, answered: 0, firstTryCorrect: 0, status: 'not_started', ...over });
		assert.strictEqual(levelStatusText(level({ status: 'none', total: 0 })), '');
		assert.strictEqual(levelStatusText(level({})), 'Not started');
		assert.strictEqual(levelStatusText(level({ status: 'in_progress', done: 14, answered: 16 })), '14 of 20');
		assert.strictEqual(levelStatusText(level({ status: 'complete', done: 20 })), 'Complete');
		assert.strictEqual(levelFirstTryText(level({ answered: 20, firstTryCorrect: 17 })), '85% first try');
		assert.strictEqual(levelFirstTryText(level({})), '');
	});

	test('session links', () => {
		assert.strictEqual(sessionUrl('course_ais', 'daily'), '/study/session?course=course_ais&kind=daily');
		assert.strictEqual(sessionUrl('course_ais', 'level1', 'ais09-fraud-techniques'),
			'/study/session?course=course_ais&kind=level1&chapter=ais09-fraud-techniques');
	});

	test('chapter pages are recognised from their slug', () => {
		assert.deepStrictEqual(chapterFromSlug('course_ais/ais09-fraud-techniques/index'), { course: 'course_ais', folder: 'ais09-fraud-techniques' });
		assert.deepStrictEqual(chapterFromSlug('/pages/course_ais/ais09-fraud-techniques'), { course: 'course_ais', folder: 'ais09-fraud-techniques' });
		assert.strictEqual(chapterFromSlug('course_ais/index'), null);
		assert.strictEqual(chapterFromSlug('course_ais/exams/exam2'), null);
		assert.strictEqual(chapterFromSlug('slides'), null);
	});

	test('review weeks read as dates', () => {
		assert.strictEqual(formatReviewWeek('2026-11-16'), 'Week of Nov 16');
	});
});

describe('study session', () => {
	const q = (id) => ({ item_id: id, kind: 'question', prompt: id, options: ['a', 'b', 'c'], answer: 'a', folder: 'f', chapterSlug: 'c/f/index' });

	test('a missed item comes back a few questions later, marked as a retry', () => {
		const queue = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((id) => ({ question: q(id), firstTry: true }));
		const next = requeueMissed(queue, 0, q('q1'));
		assert.deepStrictEqual(next.map((x) => x.question.item_id), ['q1', 'q2', 'q3', 'q4', 'q1', 'q5', 'q6']);
		assert.strictEqual(next[4].firstTry, false);
		assert.deepStrictEqual(next[4].question.options.slice().sort(), ['a', 'b', 'c']);
	});

	test('near the end of a set, it goes last', () => {
		const queue = ['q1', 'q2'].map((id) => ({ question: q(id), firstTry: true }));
		assert.deepStrictEqual(requeueMissed(queue, 1, q('q2')).map((x) => x.question.item_id), ['q1', 'q2', 'q2']);
	});

	test('term questions say which way round they are asked', () => {
		assert.strictEqual(promptLabel({ ...q('t'), kind: 'term', direction: 'term' }), 'Which term matches this definition?');
		assert.strictEqual(promptLabel({ ...q('t'), kind: 'term', direction: 'definition' }), 'Which definition matches this term?');
		assert.strictEqual(promptLabel(q('x')), '');
	});
});
