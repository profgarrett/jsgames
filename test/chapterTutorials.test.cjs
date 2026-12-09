// Tests for src/shared/chapterTutorials.ts: every chapter it names exists,
// and every tutorial code is a real Excel.fun level.

const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const { CHAPTER_TUTORIALS, tutorialsForChapter } = require('../src/shared/chapterTutorials.ts');
const { IfLevels, DEFAULT_TUTORIAL_LEVEL_LIST } = require('../src/shared/IfLevelSchema.ts');

const PAGES = path.resolve(__dirname, '../static/pages');

describe('chapter tutorials', () => {
	test('every chapter is a real lesson folder with a page', () => {
		for (const key of Object.keys(CHAPTER_TUTORIALS)) {
			assert.ok(fs.existsSync(path.join(PAGES, key, 'index.md')), `missing page for ${key}`);
		}
	});

	test('every code is a real level and a home-page tutorial', () => {
		const codes = new Set(IfLevels.map((l) => l.code));
		for (const [key, list] of Object.entries(CHAPTER_TUTORIALS)) {
			assert.ok(list.length > 0, `${key} has an empty list`);
			for (const code of list) {
				assert.ok(codes.has(code), `${key}: ${code} is not in IfLevels`);
				assert.ok(DEFAULT_TUTORIAL_LEVEL_LIST.includes(code), `${key}: ${code} is not a listed tutorial`);
			}
		}
	});

	test('no tutorial is attached to two chapters', () => {
		const seen = new Map();
		for (const [key, list] of Object.entries(CHAPTER_TUTORIALS)) {
			for (const code of list) {
				assert.ok(!seen.has(code), `${code} is on both ${seen.get(code)} and ${key}`);
				seen.set(code, key);
			}
		}
	});

	test('the mapping Nathan asked for', () => {
		assert.deepStrictEqual(tutorialsForChapter('course_ais', 'excel01-input-formats'), ['math1', 'math2', 'math3', 'math4']);
		assert.deepStrictEqual(tutorialsForChapter('course_ais', 'excel03-functions'), ['functions1', 'functionsdates', 'functionstext1', 'functionstext2']);
		assert.deepStrictEqual(tutorialsForChapter('course_ais', 'excel05-xlookup'), ['financial1', 'financial2']);
		assert.deepStrictEqual(tutorialsForChapter('course_ais', 'excel06-if'), ['if1', 'if2', 'if3', 'if4', 'if5', 'if6', 'if7']);
	});

	test('a chapter without tutorials gets an empty list, and callers cannot change the table', () => {
		assert.deepStrictEqual(tutorialsForChapter('course_ais', 'ais08-fraud'), []);
		const list = tutorialsForChapter('course_ais', 'excel05-xlookup');
		list.push('math1');
		assert.deepStrictEqual(tutorialsForChapter('course_ais', 'excel05-xlookup'), ['financial1', 'financial2']);
	});
});
