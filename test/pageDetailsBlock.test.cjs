// Tests for the ```details collapsible block parser in src/app/pages/pageDetailsBlock.ts
//
// CustomPre (PageCodeBlock.tsx) renders a fenced block tagged `details` as a
// <details> element: first non-blank line is the summary, the rest is the
// markdown body.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const { parseDetailsBlock, DEFAULT_DETAILS_SUMMARY } = require('../src/app/pages/pageDetailsBlock.ts');

describe('parseDetailsBlock', () => {
	test('uses the first line as the summary and the rest as the body', () => {
		const result = parseDetailsBlock('Read the full chapter\n\nFirst paragraph.\n\nSecond paragraph.\n');
		assert.strictEqual(result.summary, 'Read the full chapter');
		assert.strictEqual(result.body, 'First paragraph.\n\nSecond paragraph.');
	});

	test('skips leading blank lines before the summary', () => {
		const result = parseDetailsBlock('\n\n  Transcript  \nPanel 1.');
		assert.strictEqual(result.summary, 'Transcript');
		assert.strictEqual(result.body, 'Panel 1.');
	});

	test('drops an optional dashed separator after the summary', () => {
		const result = parseDetailsBlock('Summary\n---\nBody text');
		assert.strictEqual(result.summary, 'Summary');
		assert.strictEqual(result.body, 'Body text');
	});

	test('keeps dashed lines that appear later in the body', () => {
		const result = parseDetailsBlock('Summary\n\nAbove\n\n---\n\nBelow');
		assert.strictEqual(result.body, 'Above\n\n---\n\nBelow');
	});

	test('keeps nested fenced code in the body', () => {
		const result = parseDetailsBlock('Summary\n\n```sql\nSELECT 1;\n```\n');
		assert.strictEqual(result.body, '```sql\nSELECT 1;\n```');
	});

	test('normalizes Windows line endings', () => {
		const result = parseDetailsBlock('Summary\r\n\r\nBody\r\n');
		assert.strictEqual(result.summary, 'Summary');
		assert.strictEqual(result.body, 'Body');
	});

	test('falls back to a default summary for an empty block', () => {
		assert.deepStrictEqual(parseDetailsBlock(''), { summary: DEFAULT_DETAILS_SUMMARY, body: '' });
		assert.deepStrictEqual(parseDetailsBlock(undefined), { summary: DEFAULT_DETAILS_SUMMARY, body: '' });
	});
});
