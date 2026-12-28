// Checks on the production nginx config
// (dreamhost_config/nginx/books.profgarrett.com/settings.conf) and on index.html, so
// the security headers and the Content-Security-Policy can't drift apart.

const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CONF = fs.readFileSync(path.join(ROOT, 'dreamhost_config/nginx/books.profgarrett.com/settings.conf'), 'utf8');
const INDEX_HTML = fs.readFileSync(path.join(ROOT, 'src/app/index.html'), 'utf8');

// Config lines with comments removed.
const lines = CONF.split('\n').map(l => l.replace(/#.*$/, '').trim()).filter(l => l !== '');

// Each location block's own add_header lines (nested blocks counted separately).
function header_groups() {
	const groups = [];
	const stack = [];
	for (const l of lines) {
		if (/^location\b.*\{$/.test(l)) {
			stack.push({ name: l, headers: [] });
		} else if (l === '}') {
			const g = stack.pop();
			if (g) groups.push(g);
		} else if (stack.length && l.startsWith('add_header ')) {
			stack[stack.length - 1].headers.push(l);
		}
	}
	return groups;
}

describe('nginx security headers', () => {
	const groups = header_groups();

	test('finds the location blocks', () => {
		assert.ok(groups.length >= 7, `only ${groups.length} location blocks found`);
	});

	// add_header in a location discards inherited ones, so every block needs its own.
	for (const header of ['Strict-Transport-Security', 'X-Content-Type-Options "nosniff"', 'X-Frame-Options "SAMEORIGIN"']) {
		test(`every location block sends ${header}`, () => {
			for (const g of groups) {
				assert.ok(g.headers.some(h => h.includes(header)), `${g.name} is missing ${header}`);
			}
		});
	}

	test('both HTML blocks send the same Content-Security-Policy, and nothing else does', () => {
		const with_csp = groups.filter(g => g.headers.some(h => h.includes('Content-Security-Policy')));
		assert.deepStrictEqual(with_csp.map(g => g.name).sort(), ['location / {', 'location = /index.html {']);
		const policies = with_csp.map(g => g.headers.find(h => h.includes('Content-Security-Policy')));
		assert.strictEqual(policies[0], policies[1], 'the two Content-Security-Policy copies differ');
	});

	test('the policy forbids inline and eval\'d script, plugins and framing by other sites', () => {
		const line = lines.find(l => l.startsWith('add_header Content-Security-Policy'));
		const policy = line.match(/"([^"]+)"/)[1];
		const directive = name => (policy.split(';').map(d => d.trim()).find(d => d.startsWith(name + ' ')) || '');

		const script = directive('script-src');
		assert.ok(script, 'no script-src');
		assert.ok(!script.includes("'unsafe-inline'"), 'script-src allows inline script');
		assert.ok(!script.includes("'unsafe-eval'"), 'script-src allows eval');
		assert.strictEqual(directive('object-src'), "object-src 'none'");
		assert.strictEqual(directive('frame-ancestors'), "frame-ancestors 'self'");
		assert.ok(directive('base-uri'), 'no base-uri');
	});
});

describe('index.html works under the Content-Security-Policy', () => {
	test('has no inline <script> (only src= scripts)', () => {
		const scripts = INDEX_HTML.match(/<script\b[^>]*>/g) || [];
		assert.ok(scripts.length > 0);
		for (const tag of scripts) assert.match(tag, /\ssrc=/, `inline script: ${tag}`);
	});

	test('has no inline event handlers', () => {
		assert.ok(!/\son[a-z]+\s*=/i.test(INDEX_HTML.replace(/<!--[\s\S]*?-->/g, '')),
			'index.html has an onload=/onclick= style handler, which the policy blocks');
	});

	test('loads static/head.js, which exists', () => {
		assert.match(INDEX_HTML, /<script src="\/static\/head\.js"><\/script>/);
		assert.ok(fs.existsSync(path.join(ROOT, 'static/head.js')));
	});
});
