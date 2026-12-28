// Rate limiter helpers (src/server/rate_limit.ts), used for logins, Prolific
// sign-ups and new level attempts.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	rate_limit_check, rate_limit_is_blocked, rate_limit_record, rate_limit_clear, client_ip,
} = require('../src/server/rate_limit.ts');

describe('client_ip', () => {
	test('uses req.ip (the address nginx saw), not a forged X-Forwarded-For', () => {
		const req = {
			ip: '203.0.113.7',
			headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.7' },
			socket: { remoteAddress: '127.0.0.1' },
		};
		assert.strictEqual(client_ip(req), '203.0.113.7');
	});

	test('falls back to the socket address', () => {
		assert.strictEqual(client_ip({ socket: { remoteAddress: '127.0.0.1' } }), '127.0.0.1');
	});

	test('is empty rather than throwing when nothing is known', () => {
		assert.strictEqual(client_ip({}), '');
	});
});

describe('failure-only limits', () => {
	test('blocks after max recorded failures, and clear resets it', () => {
		const key = 'test_fail:' + Math.random();
		for (let i = 0; i < 3; i++) {
			assert.strictEqual(rate_limit_is_blocked(key, 3), false);
			rate_limit_record(key, 60 * 1000);
		}
		assert.strictEqual(rate_limit_is_blocked(key, 3), true);
		rate_limit_clear(key);
		assert.strictEqual(rate_limit_is_blocked(key, 3), false);
	});

	test('peeking does not count', () => {
		const key = 'test_peek:' + Math.random();
		for (let i = 0; i < 10; i++) rate_limit_is_blocked(key, 1);
		assert.strictEqual(rate_limit_is_blocked(key, 1), false);
	});

	test('an expired window no longer blocks', async () => {
		const key = 'test_expire:' + Math.random();
		rate_limit_record(key, 20);
		assert.strictEqual(rate_limit_is_blocked(key, 1), true);
		await new Promise(r => setTimeout(r, 40));
		assert.strictEqual(rate_limit_is_blocked(key, 1), false);
	});
});

describe('rate_limit_check', () => {
	test('allows max calls in a window, then refuses', () => {
		const key = 'test_check:' + Math.random();
		assert.strictEqual(rate_limit_check(key, 2, 60 * 1000), true);
		assert.strictEqual(rate_limit_check(key, 2, 60 * 1000), true);
		assert.strictEqual(rate_limit_check(key, 2, 60 * 1000), false);
	});
});
