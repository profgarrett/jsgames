const { test, describe } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { buildStudyIndex, buildCourseIndex, folderFromPagePath } = require('../src/server/studyIndex.ts');
const { find_item_by_prompt } = require('../src/server/studyStore.ts');

describe('study index from static/pages', () => {
	const index = buildStudyIndex();

	test('builds every course with no content problems', () => {
		assert.deepStrictEqual(Array.from(index.courses.keys()), ['course_ais', 'course_dv', 'course_model']);
		assert.deepStrictEqual(index.problems, []);
	});

	/*
		Chapters the AIS hub links to whose pages have not been written yet. Students
		who click these get a missing page. When a chapter is written, remove it from
		this list (the second assertion below fails as a reminder).
	*/
	const AIS_PENDING = ['ais05-dataanalysis', 'ais06-datacleaning', 'ais18-ledger'];

	test('every AIS theory chapter has terms and coded questions', () => {
		const ais = index.courses.get('course_ais');
		const theory = ais.chapters.filter((c) => /^ais\d+/.test(c.folder));
		assert.strictEqual(theory.length, 17);

		const pending = theory.filter((c) => AIS_PENDING.includes(c.folder));
		assert.deepStrictEqual(pending.map((c) => c.folder).sort(), AIS_PENDING);
		for (const c of pending) {
			assert.ok(!fs.existsSync(path.join(__dirname, '..', 'static', 'pages', 'course_ais', c.folder, 'index.md')),
				`${c.folder} now has a page: remove it from AIS_PENDING`);
		}

		for (const c of theory.filter((c) => !AIS_PENDING.includes(c.folder))) {
			assert.ok(c.termIds.length > 0, `${c.folder} has terms`);
			assert.ok(c.questionIds.length > 0, `${c.folder} has questions`);
			assert.ok(c.questionIds.every((id) => id.startsWith(`${c.folder}-q`)), `${c.folder} codes use its prefix`);
		}
	});

	test('chapters carry their week from the hub', () => {
		const ais09 = index.courses.get('course_ais').chapters.find((c) => c.folder === 'ais09-fraud-techniques');
		assert.strictEqual(ais09.week, 'Week 11');
		assert.strictEqual(ais09.weekDate, '2027-03-22');
		assert.strictEqual(ais09.module, 'Module 3: Controls and Fraud');
	});

	test('exam review pages list the chapters they cover', () => {
		const exams = index.courses.get('course_ais').exams;
		assert.ok(exams.some((e) => e.slug === 'course_ais/exams/exam2' && e.folders.includes('ais01-overview')));
	});

	test('old practice answers and live quiz prompts map back to items', () => {
		const ais = index.courses.get('course_ais');
		const id = 'ais09-fraud-techniques-q001';
		const item = ais.items[id];
		assert.ok(item);
		assert.strictEqual(find_item_by_prompt('course_ais/ais09-fraud-techniques/index', item.prompt).item.id, id);
		assert.strictEqual(find_item_by_prompt('/pages/course_ais/ais09-fraud-techniques/index', item.prompt).item.id, id);
		assert.strictEqual(find_item_by_prompt('course_ais/ais09-fraud-techniques/index', 'Not a real question'), null);

		const live = find_item_by_prompt('course_ais/ais09-fraud-techniques/index', 'What is the definition of "Adware"?');
		assert.strictEqual(live.item.id, 'term:ais09-fraud-techniques:adware');
		assert.strictEqual(live.direction, 'definition');
	});
});

describe('study index on a small fixture', () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'study-index-'));
	const write = (rel, text) => {
		fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
		fs.writeFileSync(path.join(dir, rel), text);
	};
	write('course_t/index.md', '# T\n\n## Module 1: One\n\n### Week 1 - August 17, 2026\n\n- [t01](t01-a/index): A\n- [t02](t02-b/index): B\n');
	write('course_t/t01-a/index.md', '# A\n\n- **Alpha**: First\n- **Beta**: Second\n\n## Practice Questions\n\n1. Q one? {t01-a-q001}\n   - Yes\n   - No\n1. Q two without a code\n   - Yes\n   - No\n');
	write('course_t/t02-b/index.md', '# B\n\n## Practice Questions\n\n1. Q copied? {t01-a-q001}\n   - Yes\n   - No\n');

	test('reports questions with no code and repeated ids', () => {
		const problems = [];
		const course = buildCourseIndex('course_t', dir, new Map(), problems);
		assert.deepStrictEqual(course.chapters.map((c) => [c.folder, c.termIds.length, c.questionIds.length]), [['t01-a', 2, 1], ['t02-b', 0, 0]]);
		assert.strictEqual(problems.length, 2);
		assert.ok(problems.some((p) => /no code/.test(p)));
		assert.ok(problems.some((p) => /already used/.test(p)));
	});

	test('reading page paths map to lesson folders', () => {
		assert.strictEqual(folderFromPagePath('/pages/course_t/t01-a/index', 'course_t'), 't01-a');
		assert.strictEqual(folderFromPagePath('/pages/course_x/t01-a/index', 'course_t'), null);
	});
});
