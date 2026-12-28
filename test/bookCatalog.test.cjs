// Tests for src/app/pages/bookCatalog.ts: which course a slug is in, and who
// may open a restricted book (interface-only gate; see PageViewContainer.tsx).

const { test, describe } = require('node:test');
const assert = require('node:assert');

const { BOOKS, bookForCourse, courseOfSlug, canOpenBook } = require('../src/app/pages/bookCatalog.ts');

const visitor = { username: '', isAdmin: false };
const student = { username: 'stu', isAdmin: false };
const admin = { username: 'prof', isAdmin: true };

describe('courseOfSlug', () => {
	test('takes the course folder from a page slug', () => {
		assert.strictEqual(courseOfSlug('course_ais/ais08-fraud/index'), 'course_ais');
		assert.strictEqual(courseOfSlug('/course_ais/index'), 'course_ais');
		assert.strictEqual(courseOfSlug('course_dv/dv01-eda/index'), 'course_dv');
	});

	test('returns empty for pages outside a course', () => {
		assert.strictEqual(courseOfSlug('slides'), '');
		assert.strictEqual(courseOfSlug(''), '');
		assert.strictEqual(courseOfSlug(undefined), '');
	});
});

describe('canOpenBook', () => {
	const ais = bookForCourse('course_ais');
	const dv = bookForCourse('course_dv');

	test('only AIS is restricted', () => {
		assert.deepStrictEqual(BOOKS.filter((b) => b.restricted).map((b) => b.course), ['course_ais']);
	});

	test('open books open for everyone', () => {
		assert.strictEqual(canOpenBook(dv, visitor, []), true);
		assert.strictEqual(canOpenBook(null, visitor, []), true);
	});

	test('restricted book: visitors and unenrolled students are turned away', () => {
		assert.strictEqual(canOpenBook(ais, visitor, ['course_ais']), false);
		assert.strictEqual(canOpenBook(ais, student, []), false);
		assert.strictEqual(canOpenBook(ais, student, ['course_dv']), false);
	});

	test('restricted book: enrolled students and admins get in', () => {
		assert.strictEqual(canOpenBook(ais, student, ['course_dv', 'course_ais']), true);
		assert.strictEqual(canOpenBook(ais, admin, []), true);
	});
});
