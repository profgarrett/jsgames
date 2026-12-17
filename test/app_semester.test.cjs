// Tests for src/server/app_semester.ts and src/app/admin/semesterInsights.ts
//
// The route needs a database. Covered here: the date window and time-zone
// handling (a wrong offset silently shifts every day/hour bucket), the
// population filter, and the pure aggregation that turns per-user-day rows
// into the report's headline, series and engagement buckets.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	parse_date, parse_id_list, add_days, days_between, shift_year, week_start,
	tz_offset_minutes, local_midnight_utc, sql_utc, make_window,
	offset_segments, local_sql, population_sql, median,
	summarize_users, headline, series, engagement, effective_end, parse_username_list, PAGE_COURSE, S,
} = require('../src/server/app_semester.ts');

const { build_insights, fmt_change, fmt_hour } = require('../src/app/admin/semesterInsights.ts');

const TZ = 'America/New_York';

describe('dates', () => {
	test('parse_date rejects impossible dates', () => {
		assert.strictEqual(parse_date('2026-08-15'), '2026-08-15');
		assert.strictEqual(parse_date('2026-02-30'), null);
		assert.strictEqual(parse_date('8/15/2026'), null);
	});
	test('parse_id_list keeps positive integers once', () => {
		assert.deepStrictEqual(parse_id_list('3, 1,x,3,-2'), [3, 1]);
		assert.deepStrictEqual(parse_id_list(undefined), []);
	});
	test('add_days / days_between roll over months and years', () => {
		assert.strictEqual(add_days('2026-12-31', 1), '2027-01-01');
		assert.strictEqual(days_between('2026-08-15', '2026-12-20'), 127);
	});
	test('shift_year clamps Feb 29', () => {
		assert.strictEqual(shift_year('2028-02-29', -1), '2027-02-28');
		assert.strictEqual(shift_year('2026-08-15', -1), '2025-08-15');
	});
	test('week_start is the Monday', () => {
		assert.strictEqual(week_start('2026-12-17'), '2026-12-14');  // Thursday
		assert.strictEqual(week_start('2026-12-14'), '2026-12-14');  // Monday
		assert.strictEqual(week_start('2026-12-20'), '2026-12-14');  // Sunday
	});
});

describe('time zone', () => {
	test('offsets follow DST', () => {
		assert.strictEqual(tz_offset_minutes(TZ, new Date('2026-07-01T12:00:00Z')), -240);
		assert.strictEqual(tz_offset_minutes(TZ, new Date('2026-12-01T12:00:00Z')), -300);
	});
	test('local midnight in UTC', () => {
		assert.strictEqual(sql_utc(local_midnight_utc('2026-08-15', TZ)), '2026-08-15 04:00:00');
		assert.strictEqual(sql_utc(local_midnight_utc('2026-12-21', TZ)), '2026-12-21 05:00:00');
	});
	test('window end is exclusive local midnight after the end date', () => {
		const w = make_window('2026-08-15', '2026-12-20', TZ);
		assert.strictEqual(w.from, '2026-08-15 04:00:00');
		assert.strictEqual(w.to, '2026-12-21 05:00:00');
	});
	test('segments split at the November fall-back', () => {
		const segs = offset_segments(TZ, Date.parse('2026-08-15T00:00:00Z'), Date.parse('2026-12-21T00:00:00Z'));
		assert.strictEqual(segs.length, 2);
		assert.strictEqual(segs[0].offset, -240);
		assert.strictEqual(sql_utc(segs[0].until), '2026-11-01 06:00:00');
		assert.strictEqual(segs[1].offset, -300);
		assert.strictEqual(segs[1].until, null);
	});
	test('local_sql binds boundaries as parameters', () => {
		const one = local_sql('e.ts', [{ until: null, offset: -300 }]);
		assert.deepStrictEqual(one.values, [-300]);
		const two = local_sql('e.ts', [{ until: Date.parse('2026-11-01T06:00:00Z'), offset: -240 }, { until: null, offset: -300 }]);
		assert.match(two.sql, /CASE WHEN e\.ts < \? THEN \? ELSE \? END/);
		assert.deepStrictEqual(two.values, ['2026-11-01 06:00:00', -240, -300]);
	});
});

describe('collation', () => {
	test('S() pins a column to one collation', () => {
		assert.strictEqual(S('u.username'), '(CONVERT(u.username USING utf8mb4) COLLATE utf8mb4_unicode_ci)');
	});
	test('population predicates compare usernames under the same collation', () => {
		const p = population_sql('e.username', { idsections: [1], include_staff: false, exclude: [] });
		assert.match(p.sql, /COLLATE utf8mb4_unicode_ci\) NOT IN/);
		assert.match(p.sql, /xu\.username USING utf8mb4\) COLLATE utf8mb4_unicode_ci\) = \(CONVERT\(e\.username/);
	});
});

describe('population_sql', () => {
	test('always excludes some usernames, staff by default', () => {
		const p = population_sql('e.username', { idsections: [], include_staff: false });
		assert.match(p.sql, /CONVERT\(e\.username USING utf8mb4\) COLLATE utf8mb4_unicode_ci\) NOT IN \(\?\)/);
		assert.match(p.sql, /role <> 'student'/);
		assert.ok(Array.isArray(p.values[0]) && p.values[0].length >= 1);
	});
	test('section filter binds the id list', () => {
		const p = population_sql('u.username', { idsections: [4, 5], include_staff: true });
		assert.doesNotMatch(p.sql, /role <> 'student'/);
		assert.deepStrictEqual(p.values[p.values.length - 1], [4, 5]);
	});
});

const row = (username, day, extra = {}) => ({
	username, day, views: 1, secs: 600, answers: 0, correct: 0, first_tries: 0, first_correct: 0,
	levels: 0, levels_done: 0, live: 0, ...extra,
});

describe('aggregation', () => {
	const rows = [
		row('a', '2026-09-01', { answers: 10, correct: 8, first_tries: 10, first_correct: 7 }),
		row('a', '2026-09-02'),
		row('a', '2026-09-08'),
		row('b', '2026-09-08', { secs: 0, views: 0, levels: 1, levels_done: 1 }),
	];
	test('summarize_users', () => {
		const u = summarize_users(rows);
		assert.strictEqual(u.get('a').active_days, 3);
		assert.strictEqual(u.get('a').first_day, '2026-09-01');
		assert.strictEqual(u.get('a').last_day, '2026-09-08');
		assert.strictEqual(u.get('b').levels_done, 1);
	});
	test('headline', () => {
		const h = headline(rows);
		assert.strictEqual(h.active_users, 2);
		assert.strictEqual(h.user_days, 4);
		assert.strictEqual(h.active_seconds, 1800);
		assert.strictEqual(h.accuracy, 0.8);
		assert.strictEqual(h.first_try_accuracy, 0.7);
		assert.strictEqual(h.median_active_days, 2);
	});
	test('series zero-fills and counts distinct weekly users', () => {
		const s = series(rows, '2026-08-31', '2026-09-13');
		assert.strictEqual(s.daily.length, 14);
		assert.strictEqual(s.weekly.length, 2);
		assert.deepStrictEqual(s.weekly.map(w => w.users), [1, 2]);
	});
	test('engagement buckets cover every active user once', () => {
		const e = engagement(summarize_users(rows));
		assert.strictEqual(e.reduce((a, b) => a + b.users, 0), 2);
	});
	test('median', () => {
		assert.strictEqual(median([]), 0);
		assert.strictEqual(median([3, 1, 2]), 2);
		assert.strictEqual(median([1, 2, 3, 4]), 2.5);
	});
});

describe('term end and exclusions', () => {
	test('effective_end skips the quiet tail after finals', () => {
		const weekly = [
			{ week: '2026-11-16', users: 80 }, { week: '2026-11-23', users: 45 },
			{ week: '2026-11-30', users: 60 }, { week: '2026-12-07', users: 3 }, { week: '2026-12-14', users: 1 },
		];
		assert.strictEqual(effective_end(weekly, '2026-12-20'), '2026-12-06');
	});
	test('effective_end never passes the window end', () => {
		assert.strictEqual(effective_end([{ week: '2026-12-14', users: 5 }], '2026-12-16'), '2026-12-16');
	});
	test('parse_username_list', () => {
		assert.deepStrictEqual(parse_username_list(' a@b.com, garrettn;garrettn '), ['a@b.com', 'garrettn']);
		assert.deepStrictEqual(parse_username_list(undefined), []);
	});
	test('PAGE_COURSE handles both path styles', () => {
		assert.match(PAGE_COURSE('q.page'), /LEFT\(q\.page, 7\) = '\/pages\/'/);
	});
});

describe('insights', () => {
	test('formatting helpers', () => {
		assert.strictEqual(fmt_change(0.25), '+25%');
		assert.strictEqual(fmt_change(-0.1), '−10%');
		assert.strictEqual(fmt_change(null), 'new');
		assert.strictEqual(fmt_hour(0), '12am');
		assert.strictEqual(fmt_hour(13), '1pm');
	});
	test('empty report', () => {
		const out = build_insights({ current: { active_users: 0 }, prior: {} });
		assert.strictEqual(out.length, 1);
	});
	test('compares against last year', () => {
		const out = build_insights({
			current: { active_users: 120, active_seconds: 360000, answers: 0, answer_users: 0, median_active_days: 6, new_users: 0 },
			prior: { active_users: 100, active_seconds: 300000, answers: 0 },
			engagement: [], weekly: [], heatmap: [], courses: [], sections: [], students: [],
		});
		assert.match(out[0].text, /120 students were active, \+20%/);
		assert.strictEqual(out[0].kind, 'good');
	});
});
