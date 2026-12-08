const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	formatShare, formatRatio, elementStatus, levelFirstTryText, sessionUrl, reviewUrl, chapterFromSlug, formatShortDate,
} = require('../src/app/study/studyFormat.ts');
const { requeueMissed, promptLabel } = require('../src/app/study/StudyQuestions.tsx');

describe('study formatting', () => {
	test('shares and ratios', () => {
		assert.strictEqual(formatShare(0.625), '63%');
		assert.strictEqual(formatShare(null), '—');
		assert.strictEqual(formatRatio(7, 10), '70%');
		assert.strictEqual(formatRatio(0, 0), '—');
	});

	test('what a chapter element cell says', () => {
		const el = (over) => ({
			element: 'terms', total: 20, mark: 'none', done: 0, completedDay: null, nextChange: null, answered: 0, firstTryCorrect: 0, ...over,
		});
		assert.deepStrictEqual(elementStatus(el({})), { text: 'Not done', detail: '' });
		assert.deepStrictEqual(elementStatus(el({ done: 12 })), { text: '12 of 20', detail: '' });
		assert.deepStrictEqual(elementStatus(el({ mark: 'green', done: 20, completedDay: '2026-11-20', nextChange: { day: '2026-11-27', mark: 'light' } })),
			{ text: 'Done Nov 20', detail: 'Review from Nov 27' });
		assert.deepStrictEqual(elementStatus(el({ mark: 'light', done: 20, completedDay: '2026-11-10', nextChange: { day: '2026-11-24', mark: 'red' } })),
			{ text: 'Review', detail: 'Done Nov 10 · overdue Nov 24' });
		assert.deepStrictEqual(elementStatus(el({ mark: 'red', done: 20, completedDay: '2026-11-03', nextChange: { day: '2026-11-24', mark: 'expired' } })),
			{ text: 'Review overdue', detail: 'Done Nov 3 · redo from Nov 24' });
		assert.deepStrictEqual(elementStatus(el({ mark: 'expired', completedDay: '2026-10-01' })), { text: 'Redo', detail: 'Last done Oct 1' });
		assert.deepStrictEqual(elementStatus(el({ mark: 'expired', done: 5, completedDay: '2026-10-01' })), { text: 'Redo: 5 of 20', detail: 'Last done Oct 1' });
		assert.strictEqual(levelFirstTryText(el({ answered: 20, firstTryCorrect: 17 })), '85% first try');
		assert.strictEqual(levelFirstTryText(el({})), '');
	});

	test('session and review links', () => {
		assert.strictEqual(sessionUrl('course_ais', 'level1', 'ais09-fraud-techniques'),
			'/study/session?course=course_ais&kind=level1&chapter=ais09-fraud-techniques');
		assert.strictEqual(reviewUrl('course_ais'), '/study/review?course=course_ais');
	});

	test('chapter pages are recognised from their slug', () => {
		assert.deepStrictEqual(chapterFromSlug('course_ais/ais09-fraud-techniques/index'), { course: 'course_ais', folder: 'ais09-fraud-techniques' });
		assert.deepStrictEqual(chapterFromSlug('/pages/course_ais/ais09-fraud-techniques'), { course: 'course_ais', folder: 'ais09-fraud-techniques' });
		assert.strictEqual(chapterFromSlug('course_ais/index'), null);
		assert.strictEqual(chapterFromSlug('course_ais/exams/exam2'), null);
		assert.strictEqual(chapterFromSlug('slides'), null);
	});

	test('short dates', () => {
		assert.strictEqual(formatShortDate('2026-11-16'), 'Nov 16');
		assert.strictEqual(formatShortDate(null), '');
		assert.strictEqual(formatShortDate('soon'), 'soon');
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
