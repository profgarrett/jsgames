// Admin "Set password" (src/app/admin/AdminSetPasswordModal.tsx, AdminUserTable.tsx).
// The server side is covered by validate_set_password_input in app_admin.test.cjs.

const { test, describe } = require('node:test');
const assert = require('node:assert');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const { generate_password } = require('../src/app/admin/AdminSetPasswordModal.tsx');
const AdminUserTable = require('../src/app/admin/AdminUserTable.tsx').default;

describe('generate_password', () => {
	test('is 14 characters from an alphabet with no look-alikes', () => {
		for (let i = 0; i < 200; i++) {
			const p = generate_password();
			assert.strictEqual(p.length, 14);
			assert.match(p, /^[a-km-zA-HJ-NP-Z2-9]+$/);
		}
	});

	test('does not repeat', () => {
		const seen = new Set();
		for (let i = 0; i < 500; i++) seen.add(generate_password());
		assert.strictEqual(seen.size, 500);
	});
});

describe('AdminUserTable password column', () => {
	test('offers Set password only for password accounts', () => {
		const users = [
			{ iduser: 1, username: 'pw@x.com', auth_provider: 'password', sections: [] },
			{ iduser: 2, username: 'g@x.com', auth_provider: 'google', sections: [] },
			{ iduser: 3, username: 'prolific_abc', auth_provider: 'prolific', sections: [] },
		];
		const html = renderToStaticMarkup(React.createElement(AdminUserTable, {
			users, onRemove: () => {}, onSetPassword: () => {},
		}));
		assert.strictEqual((html.match(/>Set password</g) || []).length, 1);
		assert.ok(html.includes('Set a new password for pw@x.com'));
		assert.ok(html.includes('>google<'));
		assert.ok(html.includes('>prolific<'));
	});
});
