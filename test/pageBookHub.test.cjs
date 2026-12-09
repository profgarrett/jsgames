// Tests for the book-style reading layout helpers in src/app/pages/PageBookHub.ts
// and removeOutcomesBlock in src/app/pages/PageExamOutcomes.ts.
//
// A course hub page (course_dv/index, course_ais/index, ...) is read as the
// book's table of contents: "## Module" headings become sections, "### Week"
// headings become groups, and bulleted lesson links become chapters.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	getChapterCode,
	parseBookHub,
	findChapterContext,
	extractTitle,
	sameSlug,
	weekNumber,
	currentWeekDate,
} = require('../src/app/pages/PageBookHub.ts');
const { removeOutcomesBlock, extractOutcomesBullets } = require('../src/app/pages/PageExamOutcomes.ts');

const DV_HUB = `# Business Data and Visualization

**Nathan Garrett, PhD CPA**

<!----
# Data Viz Study Notes
- [hidden](dv99-hidden/index)
---->

This course introduces students to data analysis.

## Module 1: Data Visualization

### Week 1 - August 17, 2026

- [Okta](/pages/course_ais/okta/index) Sign in with a laptop fingerprint reader
- [dv00. File management](dv00-files/index)
- [dv01. EDA process](dv01-eda/index)

Optional Reading:

- [High Income skills](https://ofdollarsanddata.com/high-income-skills/)

### Week 3 - August 31, 2026

- *DataCamp: Introduction to Tableau, Part 1*
- [dv40. Colors](dv40-colors/index)
- [dv45. Presentation](dv45-presentations/index)

## Module 2: Tableau

See [dv40](dv40-colors/index) again before starting.

- [tb01. Interface](tb01-interface/index)

## Further Resources

- [ColorBrewer](https://colorbrewer2.org/)
`;

const AIS_HUB = `# Accounting Information Systems Textbook

## Module 1: Excel Core Skills

### Week 2 - August 24, 2026

- [excel01](excel01-input-formats/index): Inputting data and basic formatting
<!-- - [excel08](excel08-charts2/index): Charts Part 2 -->

## Module 2: AIS Overview & SDLC

- [AIS Chapter 8](ais08-fraud/index): Fraud and Errors
`;

describe('getChapterCode', () => {
	test('reads the code and number from the lesson folder', () => {
		assert.deepStrictEqual(getChapterCode('course_dv/dv40-colors/index'), { code: 'dv40', number: '40' });
	});

	test('drops leading zeros from the number', () => {
		assert.deepStrictEqual(getChapterCode('course_ais/ais08-fraud/index'), { code: 'ais08', number: '8' });
		assert.deepStrictEqual(getChapterCode('course_ais/excel01-input-formats'), { code: 'excel01', number: '1' });
	});

	test('a page nested inside a lesson uses that lesson\'s code', () => {
		assert.deepStrictEqual(getChapterCode('course_dv/sql01-introduction/whydb/index'), { code: 'sql01', number: '1' });
	});

	test('hub, exam and unnumbered pages have no chapter code', () => {
		assert.strictEqual(getChapterCode('course_dv/index'), null);
		assert.strictEqual(getChapterCode('course_dv/exams/exam2'), null);
		assert.strictEqual(getChapterCode('course_ais/okta/index'), null);
		assert.strictEqual(getChapterCode('about'), null);
		assert.strictEqual(getChapterCode(''), null);
	});
});

describe('parseBookHub', () => {
	const hub = parseBookHub(DV_HUB, 'course_dv/index', 'course_dv');

	test('uses the hub H1 as the book title', () => {
		assert.strictEqual(hub.title, 'Business Data and Visualization');
	});

	test('splits module headings into kicker and name, dropping modules with no lessons', () => {
		assert.deepStrictEqual(
			hub.sections.map((s) => [s.kicker, s.name]),
			[['Module 1', 'Data Visualization'], ['Module 2', 'Tableau']],
		);
	});

	test('lists only bulleted links to pages in this course, in order, without repeats', () => {
		assert.deepStrictEqual(
			hub.sections[0].chapters.map((c) => c.slug),
			['course_dv/dv00-files/index', 'course_dv/dv01-eda/index', 'course_dv/dv40-colors/index', 'course_dv/dv45-presentations/index'],
		);
		// The paragraph link to dv40 under Module 2 is ignored; only the bullet counts.
		assert.deepStrictEqual(hub.sections[1].chapters.map((c) => c.slug), ['course_dv/tb01-interface/index']);
	});

	test('ignores links inside HTML comments', () => {
		const all = hub.sections.flatMap((s) => s.chapters.map((c) => c.slug));
		assert.ok(!all.includes('course_dv/dv99-hidden/index'));
	});

	test('strips the leading code from link text and records the week group', () => {
		const colors = hub.sections[0].chapters[2];
		assert.strictEqual(colors.code, 'dv40');
		assert.strictEqual(colors.title, 'Colors');
		assert.strictEqual(colors.group, 'Week 3');
	});

	test('drops dates from week headings in their common forms', () => {
		const md = [
			'## Module 1: Dates',
			'### Week 1 - August 17, 2026', '- [a](a1-x/index)',
			'### Week 2 (Aug. 24)', '- [b](b2-x/index)',
			'### Week 3: 8/31/2026', '- [c](c3-x/index)',
			'### Week 4, September 7', '- [d](d4-x/index)',
			'### Review week', '- [e](e5-x/index)',
			'### August 17, 2026', '- [f](f6-x/index)',
		].join('\n');
		const groups = parseBookHub(md, 'course_x/index', 'course_x').sections[0].chapters.map((c) => c.group);
		assert.deepStrictEqual(groups, ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Review week', 'August 17, 2026']);
	});

	test('prefers the description after the link when there is one', () => {
		const ais = parseBookHub(AIS_HUB, 'course_ais/index', 'course_ais');
		assert.deepStrictEqual(
			ais.sections.map((s) => s.chapters.map((c) => [c.code, c.title])),
			[[['excel01', 'Inputting data and basic formatting']], [['ais08', 'Fraud and Errors']]],
		);
		assert.strictEqual(ais.sections[1].name, 'AIS Overview & SDLC');
	});

	test('returns an empty book for empty input or no course folder', () => {
		assert.deepStrictEqual(parseBookHub('', 'course_dv/index', 'course_dv').sections, []);
		assert.deepStrictEqual(parseBookHub(DV_HUB, 'about', '').sections, []);
	});
});

describe('parseBookHub weeks', () => {
	const hub = parseBookHub(DV_HUB, 'course_dv/index', 'course_dv');
	const summary = (section) => section.weeks.map((w) => [w.label, w.date, w.chapters.map((c) => c.code)]);

	test('lists each module\'s chapters by week heading, with the heading\'s date', () => {
		assert.deepStrictEqual(summary(hub.sections[0]), [
			['Week 1', '2026-08-17', ['dv00', 'dv01']],
			['Week 3', '2026-08-31', ['dv40', 'dv45']],
		]);
	});

	test('chapters before a module\'s first week heading form an unlabelled week', () => {
		assert.deepStrictEqual(summary(hub.sections[1]), [['', null, ['tb01']]]);
	});

	test('weeks hold the same chapter objects as the module\'s flat list', () => {
		assert.deepStrictEqual(
			hub.sections[0].weeks.flatMap((w) => w.chapters),
			hub.sections[0].chapters,
		);
	});

	test('reads italic lines under a week as notes; keeps note-only weeks and drops empty ones', () => {
		const md = [
			'## Module 1: SQL',
			'*Before any week: ignored*',
			'### Week 1 - January 11, 2027',
			'',
			'*Monday, January 18 - Martin Luther King, Jr. Day (University Closed)*',
			'**SQL Project Presentation**',
			'- *DataCamp: Introduction to Tableau*',
			'Plain text is not a note',
			'- [sql01. SQL Introduction](sql01-introduction/index)',
			'### Week 2 - January 18, 2027',
			'Course introduction',
			'### Week 3 - January 25, 2027',
			'_Spring Recess - No activities_',
			'## Further Resources',
			'*Not in a module with chapters*',
		].join('\n');
		const weeks = parseBookHub(md, 'course_dv/index', 'course_dv').sections[0].weeks;
		assert.deepStrictEqual(
			weeks.map((w) => [w.label, w.notes, w.chapters.length]),
			[
				['Week 1', ['Monday, January 18 - Martin Luther King, Jr. Day (University Closed)'], 1],
				['Week 3', ['Spring Recess - No activities'], 0],
			],
		);
	});
});

describe('weekNumber', () => {
	test('reads the number from a "Week N" label', () => {
		assert.strictEqual(weekNumber('Week 3'), '3');
		assert.strictEqual(weekNumber('week 12'), '12');
	});

	test('other labels have no number', () => {
		assert.strictEqual(weekNumber('Review week'), null);
		assert.strictEqual(weekNumber('August 17, 2026'), null);
		assert.strictEqual(weekNumber(''), null);
	});
});

describe('currentWeekDate', () => {
	const md = [
		'## Module 1: A',
		'### Week 1 - January 11, 2027', '- [a](a1-x/index)',
		'### Week 2 - January 18, 2027', '- [b](b2-x/index)',
		'## Module 2: B',
		'### Week 3 - February 8, 2027', '- [c](c3-x/index)',
		'### Week 4', '- [d](d4-x/index)',
	].join('\n');
	const hub = parseBookHub(md, 'course_x/index', 'course_x');

	test('picks the week whose seven days hold the date, across modules', () => {
		assert.strictEqual(currentWeekDate(hub, '2027-01-11'), '2027-01-11');
		assert.strictEqual(currentWeekDate(hub, '2027-01-17'), '2027-01-11');
		assert.strictEqual(currentWeekDate(hub, '2027-01-18'), '2027-01-18');
		assert.strictEqual(currentWeekDate(hub, '2027-02-10'), '2027-02-08');
	});

	test('is null before the first week, in a gap and after the last week', () => {
		assert.strictEqual(currentWeekDate(hub, '2026-12-09'), null);
		assert.strictEqual(currentWeekDate(hub, '2027-01-30'), null);
		assert.strictEqual(currentWeekDate(hub, '2027-02-15'), null);
	});

	test('is null with no hub or no dated weeks', () => {
		assert.strictEqual(currentWeekDate(null, '2027-01-11'), null);
		const undated = parseBookHub('## M\n### Week 1\n- [a](a1-x/index)', 'course_x/index', 'course_x');
		assert.strictEqual(currentWeekDate(undated, '2027-01-11'), null);
	});
});

describe('findChapterContext', () => {
	const hub = parseBookHub(DV_HUB, 'course_dv/index', 'course_dv');

	test('finds the module and neighbouring chapters', () => {
		const context = findChapterContext(hub, 'course_dv/dv40-colors/index');
		assert.strictEqual(context.sectionIndex, 0);
		assert.strictEqual(context.previous.slug, 'course_dv/dv01-eda/index');
		assert.strictEqual(context.next.slug, 'course_dv/dv45-presentations/index');
	});

	test('returns the chapter itself, with its week', () => {
		const context = findChapterContext(hub, 'course_dv/dv40-colors/index');
		assert.strictEqual(context.chapter.code, 'dv40');
		assert.strictEqual(context.chapter.group, 'Week 3');
	});

	test('matches slugs written without /index, and runs across module boundaries', () => {
		const context = findChapterContext(hub, 'course_dv/dv45-presentations');
		assert.strictEqual(context.next.slug, 'course_dv/tb01-interface/index');
	});

	test('first and last chapters have no previous / next', () => {
		assert.strictEqual(findChapterContext(hub, 'course_dv/dv00-files/index').previous, null);
		assert.strictEqual(findChapterContext(hub, 'course_dv/tb01-interface/index').next, null);
	});

	test('returns null for pages not in the hub, or no hub', () => {
		assert.strictEqual(findChapterContext(hub, 'course_dv/index'), null);
		assert.strictEqual(findChapterContext(null, 'course_dv/dv40-colors/index'), null);
	});
});

describe('sameSlug', () => {
	test('ignores a trailing /index', () => {
		assert.ok(sameSlug('course_dv/dv40-colors/index', 'course_dv/dv40-colors'));
		assert.ok(!sameSlug('course_dv/dv40-colors', 'course_dv/dv45-presentations'));
	});
});

describe('extractTitle', () => {
	test('splits off the first H1', () => {
		const { title, body } = extractTitle('<script src="/x.js"></script>\n\n# Using Colors\n\nIntro text.\n\n## Section');
		assert.strictEqual(title, 'Using Colors');
		assert.strictEqual(body, '<script src="/x.js"></script>\n\n\nIntro text.\n\n## Section');
	});

	test('skips # comments in fenced code and headings in HTML comments', () => {
		const md = '<!--\n# Old title\n-->\n```python\n# a comment\n```\n# Real Title\nText';
		assert.strictEqual(extractTitle(md).title, 'Real Title');
	});

	test('returns the markdown unchanged when there is no H1', () => {
		assert.deepStrictEqual(extractTitle('## Only a section\nText'), { title: null, body: '## Only a section\nText' });
	});
});

describe('removeOutcomesBlock', () => {
	test('removes the marker and its list, keeping what follows', () => {
		const md = '# Title\n\n**Outcomes**:\n\n- One\n- Two\n\n**Links**\n- [Slides](x)\n';
		assert.strictEqual(removeOutcomesBlock(md), '# Title\n\n\n**Links**\n- [Slides](x)\n');
	});

	test('removes intro prose between the marker and the list', () => {
		const md = '**Outcomes**\n\nAfter completing this module, you should be able to:\n\n- One\n\n## Next';
		assert.strictEqual(removeOutcomesBlock(md), '\n## Next');
		assert.deepStrictEqual(extractOutcomesBullets(md), ['One']);
	});

	test('leaves markdown alone when there is no list under the marker', () => {
		const md = '**Outcomes**:\n\n## Section\n- not an outcome';
		assert.strictEqual(removeOutcomesBlock(md), md);
		assert.strictEqual(removeOutcomesBlock('no outcomes here'), 'no outcomes here');
	});
});
