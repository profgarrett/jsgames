/**
	Server-side routes for the study system (mounted at /api/study).

	Self-study and self-evaluation only: everything is optional, nothing is
	locked, and nothing here is a grade or a deadline. Grades are recorded in
	the LMS.

		GET  /courses                 courses, and the ones the user's sections link to
		GET  /dashboard               a student's scores and status for one course
		GET  /session                 the questions for one study session (or set)
		POST /answer                  log one answer and move its item's schedule
		GET  /class                   instructor view of a section
		GET  /admin/overview          items per chapter, content gaps, section links
		POST /admin/section-course    link a section to a course hub
		POST /admin/migrate-quizviews import old practice quiz answers into the log
*/
import express from 'express';

import { run_mysql_query } from './mysql';
import { user_require_logged_in, user_require_admin, user_get_isadmin, nocache, log_error } from './network';
import { getStudyIndex, folderFromPagePath } from './studyIndex';
import {
	lookup_iduser, load_states, record_answer, recompute_states_for_user, find_item_by_prompt, from_stored_datetime,
} from './studyStore';
import { currentWeekIndex } from './../shared/courseContent';
import { studyDay, weekStartDay, STUBBORN_MISS_COUNT } from './../shared/studySchedule';
import {
	ICourseIndex,
	StudySessionKind,
	StudySetting,
	SESSION_KINDS,
	STUDY_SETTINGS,
	SESSION_LABELS,
	TermDirection,
	selectSessionItems,
	buildStudyQuestion,
	checkAnswer,
	summarizeDashboard,
	itemLabel,
} from './../shared/studyPlan';

import type { Request, Response, NextFunction } from 'express';

const router = express.Router();

const first_string = (value: unknown): string => {
	if (typeof value === 'string') return value;
	if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
	return '';
};

const placeholders = (n: number): string => new Array(n).fill('?').join(', ');


////////////////////////////////////////////////////////////////////////
//  Who and which course
////////////////////////////////////////////////////////////////////////

// Courses linked to the user's sections, newest section first.
const linked_courses = async (username: string): Promise<string[]> => {
	const rows = await run_mysql_query(
		`SELECT sections.course, MAX(sections.year) AS year
			FROM users
			INNER JOIN users_sections ON users.iduser = users_sections.iduser
			INNER JOIN sections ON users_sections.idsection = sections.idsection
			WHERE users.username = ? AND sections.course IS NOT NULL
			GROUP BY sections.course
			ORDER BY year DESC`,
		[username]);
	return (Array.isArray(rows) ? rows : []).map((r: any) => r.course).filter((c: string) => getStudyIndex().courses.has(c));
};

/*
	May `viewer` see `iduser`'s study data? Always for themselves and for the
	site admin; otherwise only faculty of a section the student is in.
*/
const can_view_student = async (req: Request, viewer_iduser: number, iduser: number): Promise<boolean> => {
	if (viewer_iduser === iduser || user_get_isadmin(req)) return true;
	const rows = await run_mysql_query(
		`SELECT 1 FROM users_sections teacher
			INNER JOIN users_sections student ON student.idsection = teacher.idsection
			WHERE teacher.iduser = ? AND teacher.role = 'faculty' AND student.iduser = ? LIMIT 1`,
		[viewer_iduser, iduser]);
	return Array.isArray(rows) && rows.length > 0;
};

interface ITarget {
	iduser: number;
	username: string;
	nickname: string | null;
	is_self: boolean;
}

// The student whose data a request is about: ?iduser= for instructor drill-down, else the caller.
const resolve_target = async (req: Request, res: Response): Promise<ITarget | null> => {
	const username = (req as any).session.username;
	const viewer = await lookup_iduser(username);
	if (viewer === null) {
		res.status(401).json({ error: 'unknown user' });
		return null;
	}

	const requested = first_string(req.query.iduser);
	if (requested === '' || Number(requested) === viewer) return { iduser: viewer, username, nickname: null, is_self: true };

	const iduser = Number(requested);
	if (!Number.isInteger(iduser) || !(await can_view_student(req, viewer, iduser))) {
		res.status(403).json({ error: 'not allowed to view this student' });
		return null;
	}

	const rows = await run_mysql_query('SELECT username, nickname FROM users WHERE iduser = ? LIMIT 1', [iduser]);
	if (!Array.isArray(rows) || rows.length === 0) {
		res.status(404).json({ error: 'student not found' });
		return null;
	}
	return { iduser, username: rows[0].username, nickname: rows[0].nickname ?? null, is_self: false };
};

const resolve_course = (req: Request, res: Response): ICourseIndex | null => {
	const course = first_string(req.query.course);
	const index = getStudyIndex().courses.get(course);
	if (!index) {
		res.status(400).json({ error: 'unknown course' });
		return null;
	}
	return index;
};

// Terms already answered correctly in this week's New term refreshing.
const refreshed_this_week = async (iduser: number, course: string, today: string): Promise<Set<string>> => {
	const rows = await run_mysql_query(
		`SELECT DISTINCT item_id FROM study_answers
			WHERE iduser = ? AND course = ? AND setting = 'new_terms' AND review_week = ? AND correct = 1`,
		[iduser, course, weekStartDay(today)]);
	return new Set((Array.isArray(rows) ? rows : []).map((r: any) => r.item_id));
};


////////////////////////////////////////////////////////////////////////
//  Student routes
////////////////////////////////////////////////////////////////////////

router.get('/courses',
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const index = getStudyIndex();
		const courses = Array.from(index.courses.values()).map((c) => ({ course: c.course, title: c.title }));
		const linked = await linked_courses((req as any).session.username);
		res.json({ courses, linked, default: linked[0] ?? courses[0]?.course ?? null });
	} catch (e) {
		log_error(e);
		next(e);
	}
});


router.get('/dashboard',
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const index = resolve_course(req, res);
		if (index === null) return;
		const target = await resolve_target(req, res);
		if (target === null) return;

		const today = studyDay();
		const weekIndex = currentWeekIndex(index.weeks, today);

		const [states, refreshed, readingRows, weeklyRows] = await Promise.all([
			load_states(target.iduser, index.course),
			refreshed_this_week(target.iduser, index.course, today),
			run_mysql_query(
				`SELECT page, SUM(active_seconds) AS seconds FROM pageviews
					WHERE username = ? AND page LIKE ? GROUP BY page`,
				[target.username, `/pages/${index.course}/%`]),
			run_mysql_query(
				`SELECT review_week, setting, item_id, correct, first_try FROM study_answers
					WHERE iduser = ? AND course = ? AND setting IN ('old_terms', 'new_terms')`,
				[target.iduser, index.course]),
		]);

		const reading = new Map<string, number>();
		for (const row of Array.isArray(readingRows) ? readingRows : []) {
			const folder = folderFromPagePath(row.page, index.course);
			if (folder) reading.set(folder, (reading.get(folder) ?? 0) + (Number(row.seconds) || 0));
		}

		const dashboard = summarizeDashboard({
			index, states, today, weekIndex,
			refreshedThisWeek: refreshed,
			readingSecondsByFolder: reading,
			weeklyRows: Array.isArray(weeklyRows) ? weeklyRows : [],
		});

		res.json({
			...dashboard,
			student: target.is_self ? null : { iduser: target.iduser, username: target.username, nickname: target.nickname },
		});
	} catch (e) {
		log_error(e);
		next(e);
	}
});


router.get('/session',
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const index = resolve_course(req, res);
		if (index === null) return;

		const kind = first_string(req.query.kind) as StudySessionKind;
		if (!SESSION_KINDS.includes(kind)) return res.status(400).json({ error: 'unknown session kind' });

		const chapterFolder = first_string(req.query.chapter);
		const chapter = index.chapters.find((c) => c.folder === chapterFolder) ?? null;
		if ((kind === 'level1' || kind === 'level2') && chapter === null) return res.status(400).json({ error: 'unknown chapter' });

		const iduser = await lookup_iduser((req as any).session.username);
		if (iduser === null) return res.status(401).json({ error: 'unknown user' });

		const today = studyDay();
		const weekIndex = currentWeekIndex(index.weeks, today);
		const [states, refreshed] = await Promise.all([
			load_states(iduser, index.course),
			kind === 'new_terms' ? refreshed_this_week(iduser, index.course, today) : Promise.resolve(new Set<string>()),
		]);

		const selection = selectSessionItems(kind, {
			index, states, today, weekIndex,
			chapter: chapter?.folder,
			refreshedThisWeek: refreshed,
		});

		const questions = selection.ids.map((id) => buildStudyQuestion(index.items[id], index));

		res.json({
			course: index.course,
			courseTitle: index.title,
			kind,
			label: SESSION_LABELS[kind],
			chapter: chapter ? { folder: chapter.folder, title: chapter.title, slug: chapter.slug } : null,
			questions,
			total: selection.total,
			remaining: selection.practiceAll ? 0 : Math.max(0, selection.total - questions.length),
			practiceAll: selection.practiceAll,
		});
	} catch (e) {
		log_error(e);
		next(e);
	}
});


router.post('/answer',
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const body = req.body || {};
		const item = getStudyIndex().items.get(first_string(body.item_id));
		if (!item) return res.status(400).json({ error: 'unknown item' });

		const setting = first_string(body.setting) as StudySetting;
		if (!STUDY_SETTINGS.includes(setting)) return res.status(400).json({ error: 'unknown setting' });

		const response = first_string(body.response).trim();
		if (response === '') return res.status(400).json({ error: 'missing response' });

		const direction: TermDirection | undefined = body.direction === 'definition' ? 'definition' : body.direction === 'term' ? 'term' : undefined;

		const iduser = await lookup_iduser((req as any).session.username);
		if (iduser === null) return res.status(401).json({ error: 'unknown user' });

		// Judged here, never trusted from the browser.
		const correct = checkAnswer(item, response, direction);
		await record_answer({ iduser, item, setting, response, correct, first_try: body.first_try !== false });

		res.json({ correct });
	} catch (e) {
		log_error(e);
		next(e);
	}
});


////////////////////////////////////////////////////////////////////////
//  Instructor view
////////////////////////////////////////////////////////////////////////

/*
	How a section uses the system and which items cause trouble. No grades,
	rosters or exports: grading happens in the LMS.
*/
router.get('/class',
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const idsection = Number(first_string(req.query.idsection));
		if (!Number.isInteger(idsection)) return res.status(400).json({ error: 'invalid section' });

		const viewer = await lookup_iduser((req as any).session.username);
		if (viewer === null) return res.status(401).json({ error: 'unknown user' });

		if (!user_get_isadmin(req)) {
			const teaching = await run_mysql_query(
				`SELECT 1 FROM users_sections WHERE iduser = ? AND idsection = ? AND role = 'faculty' LIMIT 1`,
				[viewer, idsection]);
			if (!Array.isArray(teaching) || teaching.length === 0) return res.status(403).json({ error: 'not faculty in this section' });
		}

		const sectionRows = await run_mysql_query('SELECT idsection, code, title, year, term, course FROM sections WHERE idsection = ?', [idsection]);
		if (!Array.isArray(sectionRows) || sectionRows.length === 0) return res.status(404).json({ error: 'section not found' });
		const section = sectionRows[0];

		const studyIndex = getStudyIndex();
		const courses = Array.from(studyIndex.courses.values()).map((c) => ({ course: c.course, title: c.title }));
		const course = first_string(req.query.course) || section.course || '';
		const index = studyIndex.courses.get(course);
		if (!index) return res.json({ section, courses, course: null });

		const students = await run_mysql_query(
			`SELECT users.iduser, users.username, users.nickname FROM users_sections
				INNER JOIN users ON users.iduser = users_sections.iduser
				WHERE users_sections.idsection = ? AND users_sections.role = 'student'
				ORDER BY users.username`,
			[idsection]);
		const studentList = Array.isArray(students) ? students : [];
		const ids = studentList.map((s: any) => s.iduser);

		const chapters = index.chapters
			.filter((c) => c.termIds.length + c.questionIds.length > 0)
			.map((c) => ({ folder: c.folder, slug: c.slug, title: c.title, week: c.week, terms: c.termIds.length, questions: c.questionIds.length }));

		if (ids.length === 0) return res.json({ section, courses, course: index.course, chapters, students: [], weekly: [], items: [] });

		const [stateRows, weeklyRows, itemRows] = await Promise.all([
			run_mysql_query(
				`SELECT iduser, item_id, chapter, correct_count, miss_count FROM study_item_states
					WHERE course = ? AND iduser IN (${placeholders(ids.length)})`,
				[index.course, ...ids]),
			run_mysql_query(
				`SELECT review_week, setting, COUNT(DISTINCT iduser) AS students,
						SUM(first_try = 1 AND correct = 1) AS first_try_correct, SUM(first_try = 1) AS first_try_total
					FROM study_answers
					WHERE course = ? AND setting IN ('old_terms', 'new_terms') AND iduser IN (${placeholders(ids.length)})
					GROUP BY review_week, setting
					ORDER BY review_week DESC, setting`,
				[index.course, ...ids]),
			run_mysql_query(
				`SELECT item_id, COUNT(*) AS answers, SUM(first_try = 1) AS first_try_total,
						SUM(first_try = 1 AND correct = 1) AS first_try_correct
					FROM study_answers
					WHERE course = ? AND iduser IN (${placeholders(ids.length)})
					GROUP BY item_id`,
				[index.course, ...ids]),
		]);

		// Per student and chapter: terms and questions answered correctly at least once.
		const progress = new Map<number, Record<string, { d: number; q: number }>>();
		const stubborn = new Map<string, number>();
		for (const row of Array.isArray(stateRows) ? stateRows : []) {
			const item = index.items[row.item_id];
			if (!item) continue;
			if (Number(row.miss_count) >= STUBBORN_MISS_COUNT) stubborn.set(item.id, (stubborn.get(item.id) ?? 0) + 1);
			if (Number(row.correct_count) <= 0) continue;
			const mine = progress.get(row.iduser) ?? {};
			const cell = mine[item.folder] ?? { d: 0, q: 0 };
			if (item.kind === 'term') cell.d += 1;
			else cell.q += 1;
			mine[item.folder] = cell;
			progress.set(row.iduser, mine);
		}

		// Item analysis: most-missed first (lowest first-try share), stubborn items included.
		const items = (Array.isArray(itemRows) ? itemRows : [])
			.map((row: any) => {
				const item = index.items[row.item_id];
				if (!item) return null;
				const total = Number(row.first_try_total) || 0;
				const right = Number(row.first_try_correct) || 0;
				return {
					item_id: item.id,
					kind: item.kind,
					label: itemLabel(item),
					folder: item.folder,
					chapterSlug: item.chapterSlug,
					answers: Number(row.answers) || 0,
					firstTryTotal: total,
					firstTryCorrect: right,
					firstTryShare: total > 0 ? right / total : null,
					stubbornStudents: stubborn.get(item.id) ?? 0,
				};
			})
			.filter((x: any) => x !== null && x.firstTryTotal > 0)
			.sort((a: any, b: any) => (a.firstTryShare - b.firstTryShare) || (b.stubbornStudents - a.stubbornStudents) || (b.firstTryTotal - a.firstTryTotal))
			.slice(0, 25);

		res.json({
			section,
			courses,
			course: index.course,
			chapters,
			students: studentList.map((s: any) => ({
				iduser: s.iduser, username: s.username, nickname: s.nickname ?? null, chapters: progress.get(s.iduser) ?? {},
			})),
			weekly: (Array.isArray(weeklyRows) ? weeklyRows : []).map((r: any) => ({
				week: r.review_week,
				setting: r.setting,
				students: Number(r.students) || 0,
				firstTryCorrect: Number(r.first_try_correct) || 0,
				firstTryTotal: Number(r.first_try_total) || 0,
			})),
			items,
		});
	} catch (e) {
		log_error(e);
		next(e);
	}
});


////////////////////////////////////////////////////////////////////////
//  Admin
////////////////////////////////////////////////////////////////////////

router.get('/admin/overview',
	nocache, user_require_logged_in, user_require_admin,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const index = getStudyIndex();
		const courses = Array.from(index.courses.values()).map((c) => ({
			course: c.course,
			title: c.title,
			weeks: c.weeks.length,
			chapters: c.chapters.map((ch) => ({
				folder: ch.folder, slug: ch.slug, title: ch.title, module: ch.module, week: ch.week,
				terms: ch.termIds.length, questions: ch.questionIds.length,
			})),
			exams: c.exams,
		}));
		const sections = await run_mysql_query(
			'SELECT idsection, code, title, year, term, course FROM sections ORDER BY year DESC, term ASC, code ASC');
		res.json({ courses, problems: index.problems, sections: Array.isArray(sections) ? sections : [] });
	} catch (e) {
		log_error(e);
		next(e);
	}
});


router.post('/admin/section-course',
	nocache, user_require_logged_in, user_require_admin,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const body = req.body || {};
		const idsection = Number(body.idsection);
		if (!Number.isInteger(idsection)) return res.status(400).json({ error: 'invalid section' });

		const course = body.course === null || body.course === '' ? null : first_string(body.course);
		if (course !== null && !getStudyIndex().courses.has(course)) return res.status(400).json({ error: 'unknown course' });

		await run_mysql_query('UPDATE sections SET course = ? WHERE idsection = ?', [course, idsection]);
		res.json({ idsection, course });
	} catch (e) {
		log_error(e);
		next(e);
	}
});


/*
	Import practice quiz answers from the old quizviews table into the answer
	log, matching each row to a question by its page and question text. Safe
	to run more than once: imported rows remember their idquizview. Rows that
	match no current question are listed, grouped by page and question.
*/
router.post('/admin/migrate-quizviews',
	nocache, user_require_logged_in, user_require_admin,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const rows = await run_mysql_query(
			`SELECT q.idquizview, q.iduser, q.username, q.page, q.question, q.answer, q.correct,
					DATE_FORMAT(q.answer_datetime, '%Y-%m-%d %H:%i:%s') AS at, u.iduser AS found_iduser
				FROM quizviews q
				LEFT OUTER JOIN users u ON u.username = q.username
				LEFT OUTER JOIN study_answers s ON s.idquizview = q.idquizview
				WHERE s.idanswer IS NULL
				ORDER BY q.answer_datetime ASC, q.idquizview ASC`);

		const inserts: any[][] = [];
		const users = new Set<number>();
		const unmatched = new Map<string, { page: string; question: string; rows: number }>();

		for (const row of Array.isArray(rows) ? rows : []) {
			const iduser = row.iduser ?? row.found_iduser;
			const match = find_item_by_prompt(row.page ?? '', row.question);
			if (!match || !iduser) {
				const key = `${row.page}|${row.question}`;
				const entry = unmatched.get(key) ?? { page: row.page ?? '', question: row.question, rows: 0 };
				entry.rows += 1;
				unmatched.set(key, entry);
				continue;
			}
			users.add(iduser);
			inserts.push([iduser, match.item.id, match.item.course, match.item.folder, 'practice', null,
				String(row.answer ?? '').slice(0, 1000), Number(row.correct) === 1 ? 1 : 0, 1, row.at, row.idquizview]);
		}

		for (let i = 0; i < inserts.length; i += 500) {
			await run_mysql_query(
				`INSERT IGNORE INTO study_answers
					(iduser, item_id, course, chapter, setting, review_week, response, correct, first_try, answer_datetime, idquizview)
					VALUES ?`,
				[inserts.slice(i, i + 500)]);
		}

		let states = 0;
		for (const iduser of users) states += await recompute_states_for_user(iduser);

		const unmatchedList = Array.from(unmatched.values()).sort((a, b) => b.rows - a.rows);
		res.json({
			imported: inserts.length,
			students: users.size,
			states,
			unmatchedRows: unmatchedList.reduce((n, u) => n + u.rows, 0),
			unmatched: unmatchedList,
			oldest: inserts.length > 0 ? from_stored_datetime(inserts[0][9]).toISOString() : null,
		});
	} catch (e) {
		log_error(e);
		next(e);
	}
});


const app_study = router;
export { app_study };
