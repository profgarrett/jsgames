// Tests for src/server/bugsnag.ts in development (DEBUG true in the local secret.js):
// BugSnag must stay off, and report_error must still behave for its callers.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const { start_bugsnag, report_error } = require('../src/server/bugsnag.ts');
const Bugsnag = require('@bugsnag/js');

describe('server BugSnag in development', () => {
	test('start_bugsnag does not start BugSnag when DEBUG is true', () => {
		start_bugsnag('20260101-000000');
		assert.strictEqual(Bugsnag.isStarted(), false);
	});

	test('report_error ignores non-errors and never throws', () => {
		assert.doesNotThrow(() => report_error('a string'));
		assert.doesNotThrow(() => report_error({ some: 'object' }));
		assert.doesNotThrow(() => report_error(undefined));
	});

	test('report_error calls done asynchronously, so the caller can log first', async () => {
		const order = [];
		await new Promise((resolve) => {
			report_error(new Error('test'), undefined, () => { order.push('done'); resolve(); });
			order.push('after call');
		});
		assert.deepStrictEqual(order, ['after call', 'done']);
	});
});
