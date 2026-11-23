const { test, describe } = require('node:test');
const assert = require('node:assert');

const { stampMarkdown, stampNotebook } = require('../scripts/lib/questionCodes.cjs');
const { checkQuestionCodes } = require('../scripts/check-question-codes.cjs');

describe('question code build guard', () => {
	test('every practice question in static/pages has a unique code', () => {
		const { total, problems } = checkQuestionCodes();
		assert.ok(total > 700, `found ${total} questions`);
		assert.deepStrictEqual(problems, []);
	});
});

describe('stampMarkdown', () => {
	const MD = [
		'## Practice Questions',
		'',
		'1. Already coded {x01-q004}',
		'   - a',
		'   - b',
		'1. New one',
		'   - a',
		'   - b',
		'1. Malformed {oops}',
		'   - a',
		'   - b',
		'1. Another new one   ',
		'   - a',
		'   - b',
	].join('\n');

	test('continues numbering after the highest code and skips malformed ones', () => {
		const { markdown, added } = stampMarkdown(MD, 'x01');
		assert.deepStrictEqual(added.map((a) => a.code), ['x01-q005', 'x01-q006']);
		const lines = markdown.split('\n');
		assert.strictEqual(lines[5], '1. New one {x01-q005}');
		assert.strictEqual(lines[8], '1. Malformed {oops}');
		assert.strictEqual(lines[11], '1. Another new one {x01-q006}');
	});

	test('keeps Windows line endings', () => {
		const { markdown } = stampMarkdown(MD.replace(/\n/g, '\r\n'), 'x01');
		assert.ok(markdown.includes('1. New one {x01-q005}\r\n'));
	});

	test('changes nothing when every question has a code', () => {
		const once = stampMarkdown(MD, 'x01').markdown;
		const twice = stampMarkdown(once, 'x01');
		assert.strictEqual(twice.added.length, 0);
		assert.strictEqual(twice.markdown, once);
	});
});

describe('stampNotebook', () => {
	const nb = {
		cells: [
			{ cell_type: 'markdown', metadata: {}, source: ['# Page\n', '\n', '## Practice Questions\n', '\n', '1. First?\n', '   - a\n', '   - b'] },
			{ cell_type: 'code', metadata: {}, source: ['1. not markdown\n'], outputs: [], execution_count: null },
			{ cell_type: 'markdown', metadata: {}, source: ['1. Second?\n', '   - a\n', '   - b\n'] },
		],
		metadata: {}, nbformat: 4, nbformat_minor: 5,
	};
	const json = JSON.stringify(nb, null, 1) + '\n';

	test('stamps markdown cells across cell boundaries and leaves code cells alone', () => {
		const result = stampNotebook(json, 'm01');
		assert.deepStrictEqual(result.added.map((a) => a.code), ['m01-q001', 'm01-q002']);
		const out = JSON.parse(result.json);
		assert.strictEqual(out.cells[0].source[4], '1. First? {m01-q001}\n');
		assert.deepStrictEqual(out.cells[1].source, ['1. not markdown\n']);
		assert.strictEqual(out.cells[2].source[0], '1. Second? {m01-q002}\n');
		assert.strictEqual(out.cells[0].source.length, 7);
	});

	test('refuses a notebook that would not round-trip byte for byte', () => {
		assert.strictEqual(stampNotebook(JSON.stringify(nb), 'm01'), null);
	});
});
