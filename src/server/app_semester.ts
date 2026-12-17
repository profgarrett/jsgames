/**
	Admin semester report.

		GET /api/admin/semester/report?start=YYYY-MM-DD&end=YYYY-MM-DD
			[&idsection=1,2,3]      only members of these sections
			[&include_staff=1]      keep faculty / non-student accounts
			[&exclude=a,b]          also leave out these usernames

	One request returns everything the end-of-semester report page needs:
	headline numbers (with the same dates one year earlier for comparison),
	daily and weekly activity, a day-of-week x hour heatmap, reading by course
	and chapter, practice (study answers, reviews, Excel levels), live quiz
	sessions, a per-section breakdown and a per-student drill-down.

	Definitions
	-----------
	An "activity event" is any of:
	  - a pageview sitting (pageviews.start_datetime)
	  - a study answer (study_answers.answer_datetime), any setting
	  - a legacy page-quiz answer (quizviews) not already imported into
	    study_answers (see POST /api/study/admin/migrate-quizviews)
	  - an Excel level/tutorial touched (iflevels.updated)
	  - joining a live quiz session (quizsession_participants.joined_datetime)

	An "active student" is an account with at least one event in the window.
	"Active days" are distinct local calendar days with an event.
	"Active time" is pageviews.active_seconds: engaged reading time reported
	by the browser and clamped server-side (see app_pageviews.ts). Time spent
	in flashcards or Excel levels is not separately timed, so active time is a
	floor, not a total.

	Times are stored in UTC. Everything is bucketed in REPORT_TZ local time.
	MySQL may not have named time zones loaded, so the UTC offset is computed
	here (DST-aware, via Intl) and passed in as a CASE over offset segments.

	Excluded by default: ADMIN_USERNAME, TEST_USERNAME, AI_AGENT_USERNAME from
	secret.js, and any account holding a non-student role in any section.

	Behind user_require_logged_in + user_require_admin.
*/
import express from 'express';
const router = express.Router();

import * as secret from './secret.js';
import { run_mysql_query } from './mysql';
import { nocache, log_error, user_require_logged_in, user_require_admin } from './network';
import { getStudyIndex } from './studyIndex';
import { PAGES_DIR } from './app_pages';
import fs from 'fs';
import path from 'path';

import type { Request, Response, NextFunction } from 'express';


export const REPORT_TZ = 'America/New_York';

// A report longer than this is almost certainly a typo in a date field.
const MAX_WINDOW_DAYS = 400;

// Students silent for this many days before the end of the window are "faded".
const FADED_DAYS = 21;

const MAX_STUDENTS = 5000;


////////////////////////////////////////////////////////////////////////
//  Parsing and date helpers (pure, exported for testing)
////////////////////////////////////////////////////////////////////////


export function parse_date( v: any ): string | null {
	if( typeof v !== 'string' ) return null;
	const s = v.trim();
	if( !/^\d{4}-\d{2}-\d{2}$/.test(s) ) return null;
	const [y, m, d] = s.split('-').map(Number);
	const t = new Date(Date.UTC(y, m - 1, d));
	if( t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d ) return null;
	return s;
}

// "1,2, 3" -> [1,2,3]. Anything that is not a positive integer is dropped.
export function parse_id_list( v: any ): number[] {
	const raw = Array.isArray(v) ? v.join(',') : (typeof v === 'string' ? v : '');
	const ids = raw.split(',').map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n > 0);
	return Array.from(new Set(ids));
}

export function parse_flag( v: any ): boolean {
	if( typeof v !== 'string' ) return false;
	const s = v.trim().toLowerCase();
	return s === '1' || s === 'true' || s === 'yes';
}

export function add_days( date: string, n: number ): string {
	const [y, m, d] = date.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function days_between( a: string, b: string ): number {
	const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
	return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}

// Same calendar date one year earlier. Feb 29 becomes Feb 28.
export function shift_year( date: string, years: number ): string {
	const [y, m, d] = date.split('-').map(Number);
	const ny = y + years;
	const last = new Date(Date.UTC(ny, m, 0)).getUTCDate();
	return `${ny}-${String(m).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

// Monday of the week containing date (local calendar date string).
export function week_start( date: string ): string {
	const [y, m, d] = date.split('-').map(Number);
	const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
	return add_days(date, -((dow + 6) % 7));
}

const offset_formatters: Record<string, Intl.DateTimeFormat> = {};

// Minutes to add to UTC to get local wall time in tz (e.g. -300 for EST).
export function tz_offset_minutes( tz: string, at: Date ): number {
	if( !offset_formatters[tz] ) offset_formatters[tz] = new Intl.DateTimeFormat('en-US', {
		timeZone: tz, hourCycle: 'h23',
		year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
	});
	const p: Record<string, string> = {};
	for( const part of offset_formatters[tz].formatToParts(at) ) p[part.type] = part.value;
	const wall = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
	return Math.round((wall - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

// 'YYYY-MM-DD HH:MM:SS' in UTC for a millisecond timestamp.
export function sql_utc( ms: number ): string {
	return new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
}

// UTC instant of local midnight starting the given local date.
export function local_midnight_utc( date: string, tz: string = REPORT_TZ ): number {
	const [y, m, d] = date.split('-').map(Number);
	const naive = Date.UTC(y, m - 1, d);
	let guess = naive - tz_offset_minutes(tz, new Date(naive)) * 60000;
	guess = naive - tz_offset_minutes(tz, new Date(guess)) * 60000;
	return guess;
}

/**
	Constant-offset segments covering [from_ms, to_ms). Each segment applies
	to timestamps before `until` (null on the last one). Found by stepping
	hourly, which is exact for every real-world zone (transitions are on the
	hour or half hour, and a half-hour step would only refine where nothing
	changes).
*/
export function offset_segments( tz: string, from_ms: number, to_ms: number ):
		Array<{ until: number | null, offset: number }> {
	const HOUR = 3600000;
	const segs: Array<{ until: number | null, offset: number }> = [];
	let current = tz_offset_minutes(tz, new Date(from_ms));
	for( let t = Math.floor(from_ms / HOUR) * HOUR + HOUR; t < to_ms + HOUR; t += HOUR ) {
		const o = tz_offset_minutes(tz, new Date(t));
		if( o !== current ) {
			segs.push({ until: t, offset: current });
			current = o;
		}
	}
	segs.push({ until: null, offset: current });
	return segs;
}

// SQL expression converting a UTC DATETIME column to local wall time.
export function local_sql( col: string, segs: Array<{ until: number | null, offset: number }> ):
		{ sql: string, values: Array<string | number> } {
	if( segs.length === 1 ) return { sql: `DATE_ADD(${col}, INTERVAL ? MINUTE)`, values: [segs[0].offset] };
	const values: Array<string | number> = [];
	let cases = '';
	for( const s of segs ) {
		if( s.until === null ) continue;
		cases += ` WHEN ${col} < ? THEN ?`;
		values.push(sql_utc(s.until), s.offset);
	}
	values.push(segs[segs.length - 1].offset);
	return { sql: `DATE_ADD(${col}, INTERVAL (CASE${cases} ELSE ? END) MINUTE)`, values };
}

export function median( xs: number[] ): number {
	if( xs.length === 0 ) return 0;
	const s = [...xs].sort((a, b) => a - b);
	const mid = Math.floor(s.length / 2);
	return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/*
	Title for a chapter folder the course hub no longer links to (renamed or
	retired chapters still have pageviews): the first '# ' heading of its page.
*/
export function chapter_heading( course: string, folder: string, pages_dir: string = PAGES_DIR ): string | null {
	if( !/^[a-z0-9_-]+$/i.test(course) || !/^[a-z0-9_-]+$/i.test(folder) ) return null;
	try {
		const md = fs.readFileSync(path.join(pages_dir, course, folder, 'index.md'), 'utf8');
		const m = md.match(/^#\s+(.+?)\s*$/m);
		return m ? `${m[1].trim()} (${folder})` : null;
	} catch {
		return null;
	}
}

/*
	The last day of real term activity: the end of the latest week whose
	active-student count is at least half a typical week. A report window
	usually runs past finals, and measuring "faded" from the window's end
	would flag everyone who simply finished the course.
*/
export function effective_end( weekly: Array<{ week: string, users: number }>, end: string ): string {
	const med = median(weekly.map(w => w.users));
	if( med === 0 ) return end;
	for( let i = weekly.length - 1; i >= 0; i-- ) {
		if( weekly[i].users >= med * 0.5 ) {
			const last = add_days(weekly[i].week, 6);
			return last < end ? last : end;
		}
	}
	return end;
}

// Active on 3+ days, but nothing in the FADED_DAYS before the student's term end.
export function is_faded( s: { active_days: number, last_day: string | null } | undefined, start: string, term_end: string ): boolean {
	if( !s || s.last_day === null || s.active_days < 3 ) return false;
	if( days_between(start, term_end) < FADED_DAYS * 2 ) return false;
	return s.last_day < add_days(term_end, -FADED_DAYS);
}

export function excluded_usernames(): string[] {
	const s: any = secret;
	return [s.ADMIN_USERNAME, s.TEST_USERNAME, s.AI_AGENT_USERNAME]
		.filter((u: any) => typeof u === 'string' && u.trim() !== '');
}


////////////////////////////////////////////////////////////////////////
//  SQL building blocks
////////////////////////////////////////////////////////////////////////


/*
	Which optional tables exist. The study tables arrived in later schema
	versions (sql29/sql30); a database restored from before then lacks them,
	and the report should still run, just without those sources.
*/
export type iTables = Set<string>;

/*
	Tables created at different times can carry different collations (the
	study tables came later, under a newer server default). UNION and '='
	across them then fail with "Illegal mix of collations", so every string
	column the report combines or compares goes through S() to one collation.
	The tables involved are small enough that losing an index on these
	comparisons does not matter.
*/
export const REPORT_COLLATION = 'utf8mb4_unicode_ci';
export const S = ( expr: string ): string => `(CONVERT(${expr} USING utf8mb4) COLLATE ${REPORT_COLLATION})`;

async function existing_tables(): Promise<iTables> {
	const rows = await run_mysql_query(
		'SELECT table_name AS t FROM information_schema.tables WHERE table_schema = DATABASE()');
	const set = new Set<string>(rows.map((r: any) => String(r.t ?? r.T ?? r.TABLE_NAME).toLowerCase()));
	// Optional columns are recorded as 'table.column'.
	const cols = await run_mysql_query(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
		WHERE table_schema = DATABASE() AND table_name = 'sections' AND column_name = 'course'`);
	for( const c of cols ) set.add(`${String(c.t).toLowerCase()}.${String(c.c).toLowerCase()}`);
	return set;
}


interface iWindow {
	start: string;		// local date, inclusive
	end: string;		// local date, inclusive
	from: string;		// UTC 'YYYY-MM-DD HH:MM:SS', inclusive
	to: string;			// UTC, exclusive
}

export function make_window( start: string, end: string, tz: string = REPORT_TZ ): iWindow {
	return {
		start, end,
		from: sql_utc(local_midnight_utc(start, tz)),
		to: sql_utc(local_midnight_utc(add_days(end, 1), tz)),
	};
}

interface iPopulation {
	idsections: number[];
	include_staff: boolean;
	exclude: string[];		// extra usernames to leave out (the admin's other accounts, test logins)
}

// "a@b.com, garrettn" -> ['a@b.com', 'garrettn']
export function parse_username_list( v: any ): string[] {
	if( typeof v !== 'string' ) return [];
	return Array.from(new Set(v.split(/[\s,;]+/).map(s => s.trim()).filter(s => s !== '' && s.length <= 100))).slice(0, 200);
}

// Which accounts count, as a predicate on a username column.
export function population_sql( col: string, pop: iPopulation ): { sql: string, values: any[] } {
	const clauses = [`${S(col)} NOT IN (?)`];
	const values: any[] = [[...excluded_usernames(), ...(pop.exclude ?? [])]];
	if( values[0].length === 0 ) values[0] = [''];

	if( !pop.include_staff ) {
		clauses.push(`NOT EXISTS (SELECT 1 FROM users xu INNER JOIN users_sections xs ON xs.iduser = xu.iduser
			WHERE ${S('xu.username')} = ${S(col)} AND xs.role <> 'student')`);
	}
	if( pop.idsections.length > 0 ) {
		clauses.push(`EXISTS (SELECT 1 FROM users yu INNER JOIN users_sections ys ON ys.iduser = yu.iduser
			WHERE ${S('yu.username')} = ${S(col)} AND ys.idsection IN (?))`);
		values.push(pop.idsections);
	}
	return { sql: clauses.join(' AND '), values };
}

// Every activity event in the window, one row each: username, ts, kind, secs, correct, first_try.
export function events_sql( w: iWindow, tables: iTables ): { sql: string, values: any[] } {
	const parts: string[] = [];
	const values: any[] = [];
	const add = ( sql: string ): void => { parts.push(sql); values.push(w.from, w.to); };

	add(`SELECT ${S('pv.username')} AS username, pv.start_datetime AS ts, ${S("'view'")} AS kind,
				pv.active_seconds AS secs, NULL AS correct, NULL AS first_try
			FROM pageviews pv
			WHERE pv.start_datetime >= ? AND pv.start_datetime < ?`);
	if( tables.has('study_answers') ) add(`SELECT ${S('u.username')}, sa.answer_datetime, ${S("'answer'")}, 0, sa.correct, sa.first_try
			FROM study_answers sa INNER JOIN users u ON u.iduser = sa.iduser
			WHERE sa.answer_datetime >= ? AND sa.answer_datetime < ?`);
	if( tables.has('quizviews') ) add(`SELECT ${S('q.username')} AS username, q.answer_datetime AS ts, ${S("'answer'")} AS kind, 0 AS secs, q.correct AS correct, NULL AS first_try
			FROM quizviews q
			WHERE q.answer_datetime >= ? AND q.answer_datetime < ?` +
			(tables.has('study_answers') ? `
				AND NOT EXISTS (SELECT 1 FROM study_answers s2 WHERE s2.idquizview = q.idquizview)` : ''));
	add(`SELECT ${S('l.username')}, l.updated, ${S("'level'")}, 0, l.completed, NULL
			FROM iflevels l
			WHERE l.updated >= ? AND l.updated < ?`);
	if( tables.has('quizsession_participants') ) add(`SELECT ${S('p.username')}, p.joined_datetime, ${S("'live'")}, 0, NULL, NULL
			FROM quizsession_participants p
			WHERE p.joined_datetime >= ? AND p.joined_datetime < ?`);
	return { sql: parts.join('\n\t\tUNION ALL\n\t\t'), values };
}


////////////////////////////////////////////////////////////////////////
//  Queries
////////////////////////////////////////////////////////////////////////


interface iUserDay {
	username: string;
	day: string;
	views: number;
	secs: number;
	answers: number;
	correct: number;
	first_tries: number;
	first_correct: number;
	levels: number;
	levels_done: number;
	live: number;
}

async function query_user_days( w: iWindow, pop: iPopulation, segs: any, tables: iTables ): Promise<iUserDay[]> {
	const local = local_sql('e.ts', segs);
	const ev = events_sql(w, tables);
	const p = population_sql('e.username', pop);
	const sql = `SELECT e.username AS username,
				DATE_FORMAT(${local.sql}, '%Y-%m-%d') AS day,
				SUM(e.kind = 'view') AS views,
				SUM(IF(e.kind = 'view', e.secs, 0)) AS secs,
				SUM(e.kind = 'answer') AS answers,
				SUM(e.kind = 'answer' AND e.correct = 1) AS correct,
				SUM(e.kind = 'answer' AND e.first_try = 1) AS first_tries,
				SUM(e.kind = 'answer' AND e.first_try = 1 AND e.correct = 1) AS first_correct,
				SUM(e.kind = 'level') AS levels,
				SUM(e.kind = 'level' AND e.correct = 1) AS levels_done,
				SUM(e.kind = 'live') AS live
			FROM ( ${ev.sql} ) e
			WHERE ${p.sql}
			GROUP BY e.username, day`;
	const rows = await run_mysql_query(sql, [...local.values, ...ev.values, ...p.values]);
	return rows.map((r: any) => ({
		username: r.username, day: r.day,
		views: Number(r.views), secs: Number(r.secs),
		answers: Number(r.answers), correct: Number(r.correct),
		first_tries: Number(r.first_tries), first_correct: Number(r.first_correct),
		levels: Number(r.levels), levels_done: Number(r.levels_done), live: Number(r.live),
	}));
}

async function query_heatmap( w: iWindow, pop: iPopulation, segs: any, tables: iTables ): Promise<number[][]> {
	const local = local_sql('e.ts', segs);
	const ev = events_sql(w, tables);
	const p = population_sql('e.username', pop);
	const sql = `SELECT DAYOFWEEK(x.lt) AS dow, HOUR(x.lt) AS hr, COUNT(DISTINCT x.username, DATE(x.lt)) AS user_hours
			FROM ( SELECT e.username AS username, ${local.sql} AS lt
					FROM ( ${ev.sql} ) e WHERE ${p.sql} ) x
			GROUP BY dow, hr`;
	const rows = await run_mysql_query(sql, [...local.values, ...ev.values, ...p.values]);
	// [Monday..Sunday][0..23]
	const grid: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));
	for( const r of rows ) {
		const mon0 = (Number(r.dow) + 5) % 7;		// MySQL: 1 = Sunday
		grid[mon0][Number(r.hr)] = Number(r.user_hours);
	}
	return grid;
}

/*
	Course and chapter from a page path. pageviews stores '/pages/course_ais/ais09-x/index';
	quizviews and quizsessions store 'course_ais/ais09-x/index'. Both normalize to the
	second form first.
*/
const PAGE_PATH = ( col: string ): string => `TRIM(LEADING '/' FROM IF(LEFT(${col}, 7) = '/pages/', SUBSTRING(${col}, 8), ${col}))`;
export const PAGE_COURSE = ( col: string ): string => `SUBSTRING_INDEX(${PAGE_PATH(col)}, '/', 1)`;
export const PAGE_CHAPTER = ( col: string ): string => `SUBSTRING_INDEX(SUBSTRING_INDEX(${PAGE_PATH(col)}, '/', 2), '/', -1)`;

async function query_reading( w: iWindow, pop: iPopulation ): Promise<{ chapters: any[], courses: any[] }> {
	const p = population_sql('pv.username', pop);
	const course_expr = PAGE_COURSE('pv.page');
	const chapter_expr = PAGE_CHAPTER('pv.page');
	const where = `pv.start_datetime >= ? AND pv.start_datetime < ? AND pv.page LIKE '/pages/%' AND ${p.sql}`;
	const values = [w.from, w.to, ...p.values];

	const chapters = await run_mysql_query(`SELECT ${course_expr} AS course, ${chapter_expr} AS chapter,
			COUNT(*) AS views, COUNT(DISTINCT pv.username) AS users, COALESCE(SUM(pv.active_seconds), 0) AS secs
		FROM pageviews pv WHERE ${where} GROUP BY course, chapter`, values);
	const courses = await run_mysql_query(`SELECT ${course_expr} AS course,
			COUNT(*) AS views, COUNT(DISTINCT pv.username) AS users, COALESCE(SUM(pv.active_seconds), 0) AS secs
		FROM pageviews pv WHERE ${where} GROUP BY course`, values);
	return { chapters, courses };
}

async function query_study( w: iWindow, pop: iPopulation, tables: iTables ): Promise<{ by_chapter: any[], by_setting: any[], by_course: any[] }> {
	const cols = `COUNT(*) AS answers, COUNT(DISTINCT a.username) AS users,
		SUM(a.correct) AS correct, SUM(a.first_try) AS first_tries,
		SUM(a.first_try = 1 AND a.correct = 1) AS first_correct`;

	/*
		One answer log: study_answers (canonical, has course/chapter/setting)
		plus legacy quizviews rows not imported into it. A quizviews row only
		has a page path, so its course and chapter are read off that path and
		its setting is 'practice' (the chapter practice quiz that wrote it).
	*/
	const parts: string[] = [];
	const values: any[] = [];
	if( tables.has('study_answers') ) {
		parts.push(`SELECT ${S('u.username')} AS username, ${S('sa.course')} AS course, ${S('sa.chapter')} AS chapter, ${S('sa.setting')} AS setting,
				sa.correct AS correct, sa.first_try AS first_try
			FROM study_answers sa INNER JOIN users u ON u.iduser = sa.iduser
			WHERE sa.answer_datetime >= ? AND sa.answer_datetime < ?`);
		values.push(w.from, w.to);
	}
	if( tables.has('quizviews') ) {
		parts.push(`SELECT ${S('q.username')} AS username, ${S(PAGE_COURSE('q.page'))} AS course, ${S(PAGE_CHAPTER('q.page'))} AS chapter,
				${S("'practice'")} AS setting, q.correct AS correct, NULL AS first_try
			FROM quizviews q
			WHERE q.answer_datetime >= ? AND q.answer_datetime < ?` +
			(tables.has('study_answers') ? ' AND NOT EXISTS (SELECT 1 FROM study_answers s2 WHERE s2.idquizview = q.idquizview)' : ''));
		values.push(w.from, w.to);
	}
	if( parts.length === 0 ) return { by_chapter: [], by_setting: [], by_course: [] };

	const p = population_sql('a.username', pop);
	const from = `FROM ( ${parts.join(' UNION ALL ')} ) a WHERE ${p.sql}`;
	const all = [...values, ...p.values];

	const by_chapter = await run_mysql_query(`SELECT a.course AS course, a.chapter AS chapter, ${cols} ${from}
		GROUP BY a.course, a.chapter`, all);
	const by_setting = await run_mysql_query(`SELECT a.setting AS setting, ${cols} ${from}
		GROUP BY a.setting`, all);
	const by_course = await run_mysql_query(`SELECT a.course AS course, ${cols} ${from}
		GROUP BY a.course`, all);
	return { by_chapter, by_setting, by_course };
}

async function query_reviews( w: iWindow, pop: iPopulation, tables: iTables ): Promise<any> {
	if( !tables.has('study_reviews') || !tables.has('study_marks') ) return { reviews: 0, users: 0, marks: [], available: false };
	const p = population_sql('u.username', pop);
	const values = [w.from, w.to, ...p.values];
	const [reviews] = await run_mysql_query(`SELECT COUNT(*) AS reviews, COUNT(DISTINCT r.iduser) AS users
		FROM study_reviews r INNER JOIN users u ON u.iduser = r.iduser
		WHERE r.created_at >= ? AND r.created_at < ? AND ${p.sql}`, values);
	const marks = await run_mysql_query(`SELECT m.element AS element, COUNT(*) AS completed, COUNT(DISTINCT m.iduser) AS users
		FROM study_marks m INNER JOIN users u ON u.iduser = m.iduser
		WHERE m.completed_at >= ? AND m.completed_at < ? AND ${p.sql}
		GROUP BY m.element`, values);
	return {
		reviews: Number(reviews?.reviews ?? 0),
		users: Number(reviews?.users ?? 0),
		marks: marks.map((m: any) => ({ element: m.element, completed: Number(m.completed), users: Number(m.users) })),
		available: true,
	};
}

async function query_levels( w: iWindow, pop: iPopulation ): Promise<any> {
	const p = population_sql('l.username', pop);
	const rows = await run_mysql_query(`SELECT l.type AS type, l.code AS code,
			SUM(l.created >= ? AND l.created < ?) AS started,
			SUM(l.completed = 1 AND l.updated >= ? AND l.updated < ?) AS completed,
			COUNT(DISTINCT l.username) AS users,
			COUNT(DISTINCT IF(l.completed = 1 AND l.updated >= ? AND l.updated < ?, l.username, NULL)) AS completers
		FROM iflevels l
		WHERE ((l.created >= ? AND l.created < ?) OR (l.updated >= ? AND l.updated < ?)) AND ${p.sql}
		GROUP BY l.type, l.code`,
		[w.from, w.to, w.from, w.to, w.from, w.to, w.from, w.to, w.from, w.to, ...p.values]);
	return rows.map((r: any) => ({
		type: r.type, code: r.code, started: Number(r.started), completed: Number(r.completed),
		users: Number(r.users), completers: Number(r.completers),
	}));
}

async function query_live( w: iWindow, pop: iPopulation, tables: iTables ): Promise<any> {
	if( !tables.has('quizsessions') || !tables.has('quizsession_participants') ) return [];
	const p = population_sql('pp.username', pop);
	const rows = await run_mysql_query(`SELECT s.idsession AS idsession, s.page AS page,
			DATE_FORMAT(s.created_datetime, '%Y-%m-%dT%TZ') AS created,
			COUNT(DISTINCT pp.idparticipant) AS participants,
			(SELECT COUNT(*) FROM quizsession_answers qa WHERE qa.idsession = s.idsession) AS answers
		FROM quizsessions s
		LEFT JOIN quizsession_participants pp ON pp.idsession = s.idsession AND ${p.sql}
		WHERE s.created_datetime >= ? AND s.created_datetime < ?
		GROUP BY s.idsession, s.page, s.created_datetime
		ORDER BY s.created_datetime`, [...p.values, w.from, w.to]);
	return rows.map((r: any) => ({
		idsession: Number(r.idsession), page: r.page, created: r.created,
		participants: Number(r.participants), answers: Number(r.answers),
	}));
}

// Earliest activity ever for each username, to tell new accounts from returning ones.
async function query_first_seen( usernames: string[], tables: iTables ): Promise<Record<string, string>> {
	const out: Record<string, string> = {};
	for( let i = 0; i < usernames.length; i += 1000 ) {
		const chunk = usernames.slice(i, i + 1000);
		const parts = [
			`SELECT ${S('username')} AS username, MIN(start_datetime) AS ts FROM pageviews WHERE username IN (?) GROUP BY username`,
			`SELECT ${S('username')}, MIN(created) AS ts FROM iflevels WHERE username IN (?) GROUP BY username`,
		];
		if( tables.has('study_answers') ) parts.push(`SELECT ${S('u.username')}, MIN(sa.answer_datetime) FROM study_answers sa
			INNER JOIN users u ON u.iduser = sa.iduser WHERE u.username IN (?) GROUP BY u.username`);
		if( tables.has('quizviews') ) parts.push(`SELECT ${S('username')}, MIN(answer_datetime) FROM quizviews WHERE username IN (?) GROUP BY username`);
		const rows = await run_mysql_query(`SELECT f.username AS username, DATE_FORMAT(MIN(f.ts), '%Y-%m-%d %H:%i:%s') AS first_ts
			FROM ( ${parts.join(' UNION ALL ')} ) f GROUP BY f.username`, parts.map(() => chunk));
		for( const r of rows ) out[r.username] = r.first_ts;
	}
	return out;
}

async function query_sections( w: iWindow, pop: iPopulation, tables: iTables ): Promise<{ sections: any[], members: any[] }> {
	const where = pop.idsections.length > 0
		? 's.idsection IN (?)'
		: 's.opens <= ? AND s.closes >= ?';
	const values: any[] = pop.idsections.length > 0 ? [pop.idsections] : [w.end, w.start];
	const sections = await run_mysql_query(`SELECT s.idsection AS idsection, s.code AS code, s.title AS title,
			s.term AS term, s.year AS year, ${tables.has('sections.course') ? 's.course' : 'NULL'} AS course,
			DATE_FORMAT(s.opens, '%Y-%m-%d') AS opens, DATE_FORMAT(s.closes, '%Y-%m-%d') AS closes
		FROM sections s WHERE ${where} ORDER BY s.year, s.term, s.code`, values);
	if( sections.length === 0 ) return { sections: [], members: [] };

	const members = await run_mysql_query(`SELECT us.idsection AS idsection, u.username AS username, us.role AS role
		FROM users_sections us INNER JOIN users u ON u.iduser = us.iduser
		WHERE us.idsection IN (?)`, [sections.map((s: any) => s.idsection)]);
	return { sections, members };
}

async function query_user_info( usernames: string[] ): Promise<Record<string, { nickname: string | null, auth_provider: string }>> {
	const out: Record<string, any> = {};
	for( let i = 0; i < usernames.length; i += 1000 ) {
		const rows = await run_mysql_query(`SELECT username, nickname, auth_provider FROM users WHERE username IN (?)`,
			[usernames.slice(i, i + 1000)]);
		for( const r of rows ) out[r.username] = {
			nickname: typeof r.nickname === 'string' && r.nickname.trim() !== '' ? r.nickname.trim() : null,
			auth_provider: r.auth_provider,
		};
	}
	return out;
}


////////////////////////////////////////////////////////////////////////
//  Assembly (pure, exported for testing)
////////////////////////////////////////////////////////////////////////


export interface iStudentSummary {
	username: string;
	active_days: number;
	views: number;
	secs: number;
	answers: number;
	correct: number;
	levels_done: number;
	live: number;
	first_day: string | null;
	last_day: string | null;
}

export function summarize_users( rows: iUserDay[] ): Map<string, iStudentSummary> {
	const users = new Map<string, iStudentSummary>();
	for( const r of rows ) {
		let s = users.get(r.username);
		if( !s ) {
			s = { username: r.username, active_days: 0, views: 0, secs: 0, answers: 0, correct: 0,
				levels_done: 0, live: 0, first_day: null, last_day: null };
			users.set(r.username, s);
		}
		s.active_days += 1;
		s.views += r.views;
		s.secs += r.secs;
		s.answers += r.answers;
		s.correct += r.correct;
		s.levels_done += r.levels_done;
		s.live += r.live;
		if( s.first_day === null || r.day < s.first_day ) s.first_day = r.day;
		if( s.last_day === null || r.day > s.last_day ) s.last_day = r.day;
	}
	return users;
}

export function headline( rows: iUserDay[] ): any {
	const users = summarize_users(rows);
	const list = Array.from(users.values());
	const sum = (f: (r: iUserDay) => number): number => rows.reduce((a, r) => a + f(r), 0);
	const answers = sum(r => r.answers);
	const first_tries = sum(r => r.first_tries);
	return {
		active_users: list.length,
		user_days: rows.length,
		views: sum(r => r.views),
		active_seconds: sum(r => r.secs),
		answers,
		accuracy: answers > 0 ? sum(r => r.correct) / answers : null,
		first_try_accuracy: first_tries > 0 ? sum(r => r.first_correct) / first_tries : null,
		levels_touched: sum(r => r.levels),
		levels_completed: sum(r => r.levels_done),
		live_joins: sum(r => r.live),
		median_active_days: median(list.map(u => u.active_days)),
		median_active_minutes: median(list.map(u => u.secs / 60)),
		answer_users: list.filter(u => u.answers > 0).length,
		reader_users: list.filter(u => u.views > 0).length,
		level_users: list.filter(u => u.levels_done > 0).length,
	};
}

// Daily and Monday-start weekly series, zero-filled across the window.
export function series( rows: iUserDay[], start: string, end: string ): { daily: any[], weekly: any[] } {
	const n = days_between(start, end) + 1;
	const daily = new Map<string, any>();
	for( let i = 0; i < n; i++ ) {
		const day = add_days(start, i);
		daily.set(day, { day, users: 0, secs: 0, views: 0, answers: 0, levels_done: 0 });
	}
	const weekly = new Map<string, any>();
	for( let i = 0; i < n; i++ ) {
		const wk = week_start(add_days(start, i));
		if( !weekly.has(wk) ) weekly.set(wk, { week: wk, users: new Set<string>(), secs: 0, views: 0, answers: 0, levels_done: 0 });
	}
	for( const r of rows ) {
		const d = daily.get(r.day);
		if( d ) { d.users += 1; d.secs += r.secs; d.views += r.views; d.answers += r.answers; d.levels_done += r.levels_done; }
		const wk = weekly.get(week_start(r.day));
		if( wk ) { wk.users.add(r.username); wk.secs += r.secs; wk.views += r.views; wk.answers += r.answers; wk.levels_done += r.levels_done; }
	}
	return {
		daily: Array.from(daily.values()),
		weekly: Array.from(weekly.values()).map(w => ({ ...w, users: w.users.size })),
	};
}

export const ENGAGEMENT_BUCKETS: Array<{ label: string, min: number, max: number }> = [
	{ label: '1 day', min: 1, max: 1 },
	{ label: '2–4 days', min: 2, max: 4 },
	{ label: '5–9 days', min: 5, max: 9 },
	{ label: '10–19 days', min: 10, max: 19 },
	{ label: '20+ days', min: 20, max: Infinity },
];

export function engagement( users: Map<string, iStudentSummary> ): any[] {
	return ENGAGEMENT_BUCKETS.map(b => {
		const inb = Array.from(users.values()).filter(u => u.active_days >= b.min && u.active_days <= b.max);
		return { label: b.label, users: inb.length, secs: inb.reduce((a, u) => a + u.secs, 0) };
	});
}

const num = (v: any): number => Number(v ?? 0);

function ratio( a: number, b: number ): number | null {
	return b > 0 ? a / b : null;
}


////////////////////////////////////////////////////////////////////////
//  Route
////////////////////////////////////////////////////////////////////////


router.get('/report',
	nocache, user_require_logged_in, user_require_admin,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const q = (req.query || {}) as Record<string, any>;
		const start = parse_date(q.start);
		const end = parse_date(q.end);
		if( start === null || end === null ) return res.status(400).json({ error: 'start and end must be YYYY-MM-DD dates.' });
		if( end < start ) return res.status(400).json({ error: 'The end date is before the start date.' });
		if( days_between(start, end) > MAX_WINDOW_DAYS ) return res.status(400).json({ error: `The window is longer than ${MAX_WINDOW_DAYS} days.` });

		const pop: iPopulation = { idsections: parse_id_list(q.idsection), include_staff: parse_flag(q.include_staff), exclude: parse_username_list(q.exclude) };

		const w = make_window(start, end);
		const pstart = shift_year(start, -1), pend = shift_year(end, -1);
		const pw = make_window(pstart, pend);

		// One segment list covers both the current window and last year's.
		const segs = offset_segments(REPORT_TZ, local_midnight_utc(pstart) - 86400000, local_midnight_utc(add_days(end, 1)) + 86400000);

		const tables = await existing_tables();
		const user_days = await query_user_days(w, pop, segs, tables);
		const prior_days = await query_user_days(pw, pop, segs, tables);
		const heatmap = await query_heatmap(w, pop, segs, tables);
		const reading = await query_reading(w, pop);
		const study = await query_study(w, pop, tables);
		const reviews = await query_reviews(w, pop, tables);
		const levels = await query_levels(w, pop);
		const live = await query_live(w, pop, tables);
		const { sections, members } = await query_sections(w, pop, tables);

		const users = summarize_users(user_days);
		const prior_users = summarize_users(prior_days);
		const active_names = Array.from(users.keys());
		const first_seen = await query_first_seen(active_names, tables);

		// Students enrolled in a reported section, so the inactive ones show up too.
		const enrolled = new Map<string, number[]>();
		for( const m of members ) {
			if( m.role !== 'student' ) continue;
			if( excluded_usernames().includes(m.username) || pop.exclude.includes(m.username) ) continue;
			if( !enrolled.has(m.username) ) enrolled.set(m.username, []);
			enrolled.get(m.username)!.push(Number(m.idsection));
		}
		const all_names = Array.from(new Set([...active_names, ...enrolled.keys()]));
		const info = await query_user_info(all_names);

		// Headline
		const current = headline(user_days);
		current.new_users = active_names.filter(u => first_seen[u] && first_seen[u] >= w.from).length;
		current.returning_users = current.active_users - current.new_users;
		current.returning_from_last_year = active_names.filter(u => prior_users.has(u)).length;
		current.enrolled_students = enrolled.size;
		current.enrolled_active = Array.from(enrolled.keys()).filter(u => users.has(u)).length;
		current.google_users = active_names.filter(u => info[u]?.auth_provider === 'google').length;
		const prior = headline(prior_days);

		// Catalog of chapters, so unopened ones can be listed.
		let catalog: any[] = [];
		try {
			const index = getStudyIndex();
			catalog = Array.from(index.courses.values()).map((c: any) => ({
				course: c.course, title: c.title,
				chapters: c.chapters.map((ch: any) => ({ folder: ch.folder, title: ch.title, module: ch.module, week: ch.week })),
			}));
		} catch (e) {
			log_error(e);
		}

		const course_rows = new Map<string, any>();
		const ensure_course = (course: string, title?: string): any => {
			if( !course_rows.has(course) ) course_rows.set(course, {
				course, title: title ?? course, views: 0, users: 0, secs: 0,
				answers: 0, answer_users: 0, correct: 0, first_tries: 0, first_correct: 0,
				chapters: new Map<string, any>(),
			});
			return course_rows.get(course);
		};
		const ensure_chapter = (c: any, folder: string, title?: string, module?: string, week?: string): any => {
			if( !c.chapters.has(folder) ) c.chapters.set(folder, {
				folder, title: title ?? chapter_heading(c.course, folder) ?? folder, module: module ?? '', week: week ?? '', in_catalog: title !== undefined,
				views: 0, users: 0, secs: 0, answers: 0, answer_users: 0, correct: 0, first_tries: 0, first_correct: 0,
			});
			return c.chapters.get(folder);
		};
		for( const c of catalog ) {
			const row = ensure_course(c.course, c.title);
			for( const ch of c.chapters ) ensure_chapter(row, ch.folder, ch.title, ch.module, ch.week);
		}
		for( const r of reading.courses ) {
			if( !r.course ) continue;
			const c = ensure_course(r.course);
			c.views = num(r.views); c.users = num(r.users); c.secs = num(r.secs);
		}
		for( const r of reading.chapters ) {
			if( !r.course ) continue;
			const ch = ensure_chapter(ensure_course(r.course), r.chapter === 'index' || r.chapter === r.course ? '(course home)' : r.chapter);
			ch.views += num(r.views); ch.users = Math.max(ch.users, num(r.users)); ch.secs += num(r.secs);
		}
		for( const r of study.by_course ) {
			const c = ensure_course(r.course);
			c.answers = num(r.answers); c.answer_users = num(r.users); c.correct = num(r.correct);
			c.first_tries = num(r.first_tries); c.first_correct = num(r.first_correct);
		}
		for( const r of study.by_chapter ) {
			const ch = ensure_chapter(ensure_course(r.course), r.chapter === 'index' || r.chapter === r.course ? '(course home)' : r.chapter);
			ch.answers = num(r.answers); ch.answer_users = num(r.users); ch.correct = num(r.correct);
			ch.first_tries = num(r.first_tries); ch.first_correct = num(r.first_correct);
		}
		const courses = Array.from(course_rows.values())
			.filter(c => c.course.startsWith('course_') || c.views > 0 || c.answers > 0)
			.map(c => ({
				...c,
				accuracy: ratio(c.correct, c.answers),
				first_try_accuracy: ratio(c.first_correct, c.first_tries),
				chapters: Array.from(c.chapters.values()).map((ch: any) => ({
					...ch,
					accuracy: ratio(ch.correct, ch.answers),
					first_try_accuracy: ratio(ch.first_correct, ch.first_tries),
				})),
			}))
			.sort((a, b) => b.secs - a.secs || b.answers - a.answers);

		// Sections
		const section_rows = sections.map((s: any) => {
			const roster = Array.from(enrolled.entries()).filter(([, ids]) => ids.includes(Number(s.idsection))).map(([u]) => u);
			const stats = roster.map(u => users.get(u)).filter(Boolean) as iStudentSummary[];
			const answers = stats.reduce((a, u) => a + u.answers, 0);
			return {
				idsection: Number(s.idsection), code: s.code, title: s.title, term: s.term, year: Number(s.year),
				course: s.course, opens: s.opens, closes: s.closes,
				enrolled: roster.length,
				active: stats.length,
				active_rate: ratio(stats.length, roster.length),
				secs: stats.reduce((a, u) => a + u.secs, 0),
				median_active_days: median(roster.map(u => users.get(u)?.active_days ?? 0)),
				median_active_minutes: median(roster.map(u => (users.get(u)?.secs ?? 0) / 60)),
				answers,
				accuracy: ratio(stats.reduce((a, u) => a + u.correct, 0), answers),
				levels_completed: stats.reduce((a, u) => a + u.levels_done, 0),
				never_active: roster.length - stats.length,
				active_end: null as string | null,
			};
		});
		// filled in once the section calendars are known (below)
		const section_codes = new Map<number, string>(sections.map((s: any) => [Number(s.idsection), s.code]));

		// Students
		const { daily, weekly } = series(user_days, start, end);
		const active_end = effective_end(weekly, end);

		/*
			"Faded" is judged against each section's own last busy week, since
			sections run on different calendars (an 8-week course ends in
			October). A student in several sections uses the latest of them;
			one in none uses the site-wide date.
		*/
		const section_end = new Map<number, string>();
		for( const sec of sections ) {
			const id = Number(sec.idsection);
			const roster = new Set(Array.from(enrolled.entries()).filter(([, ids]) => ids.includes(id)).map(([u]) => u));
			const rows = user_days.filter(r => roster.has(r.username));
			section_end.set(id, rows.length > 0 ? effective_end(series(rows, start, end).weekly, end) : active_end);
		}
		for( const row of section_rows ) row.active_end = section_end.get(row.idsection) ?? null;
		const student_end = (u: string): string => {
			const ids = enrolled.get(u) ?? [];
			const ends = ids.map(id => section_end.get(id)).filter(Boolean) as string[];
			return ends.length > 0 ? ends.sort()[ends.length - 1] : active_end;
		};
		const students = all_names.map(u => {
			const s = users.get(u);
			const ids = enrolled.get(u) ?? [];
			return {
				username: u,
				nickname: info[u]?.nickname ?? null,
				sections: ids.map(id => section_codes.get(id) ?? String(id)),
				active_days: s?.active_days ?? 0,
				views: s?.views ?? 0,
				secs: s?.secs ?? 0,
				answers: s?.answers ?? 0,
				accuracy: s ? ratio(s.correct, s.answers) : null,
				levels_completed: s?.levels_done ?? 0,
				live: s?.live ?? 0,
				first_day: s?.first_day ?? null,
				last_day: s?.last_day ?? null,
				new_account: !!(s && first_seen[u] && first_seen[u] >= w.from),
				never_active: !s,
				faded: is_faded(s, start, student_end(u)),
			};
		}).sort((a, b) => b.secs - a.secs || b.answers - a.answers).slice(0, MAX_STUDENTS);

		res.json({
			active_end,
			filter: { start, end, idsections: pop.idsections, include_staff: pop.include_staff, exclude: pop.exclude, tz: REPORT_TZ },
			compare: { start: pstart, end: pend },
			excluded: excluded_usernames().length,
			current,
			prior,
			daily,
			weekly,
			heatmap,
			engagement: engagement(users),
			prior_engagement: engagement(prior_users),
			courses,
			practice: {
				by_setting: study.by_setting.map((r: any) => ({
					setting: r.setting, answers: num(r.answers), users: num(r.users),
					accuracy: ratio(num(r.correct), num(r.answers)),
					first_try_accuracy: ratio(num(r.first_correct), num(r.first_tries)),
				})).sort((a: any, b: any) => b.answers - a.answers),
				reviews,
				levels,
			},
			live,
			sections: section_rows,
			students,
			sources: ['pageviews', 'study_answers', 'quizviews', 'iflevels', 'study_reviews', 'quizsessions'].filter(t => tables.has(t)),
			generated: new Date().toISOString(),
		});

	} catch (e) {
		log_error(e);
		next(e);
	}
});


const app_semester = router;
export { app_semester };
