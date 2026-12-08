/*
	Database reads and writes for the study system: the answer log
	(study_answers), the per-item state (study_item_states), chapter marks
	(study_marks) and reviews (study_reviews, study_review_items). See
	sql/sql29.js and sql/sql30.js for the tables, src/shared/studySchedule.ts
	and src/shared/studyMarks.ts for the rules.

	Every answer, from any setting, goes through record_answer(), so the log
	and the per-item state can never disagree about what happened.
*/
import { run_mysql_query, to_utc, from_utc_to_myql } from './mysql';
import { getStudyIndex } from './studyIndex';
import { termItemId } from './../shared/courseContent';
import { IItemState, applyAnswer, recomputeItemState, studyDay } from './../shared/studySchedule';
import { ICourseIndex, IStudyItem, StudySetting, elementItemIds } from './../shared/studyPlan';
import {
	IMarkState, IReviewGroup, ILevelAnswer, LevelKind, MarkElement,
	elementKey, elementOfItem, elementOfLevel, activePassStart, passDoneItems, replayLevelPasses, missedLastTime, storedDay,
} from './../shared/studyMarks';

// question/response columns are VARCHAR(1000).
const MAX_RESPONSE_LENGTH = 1000;

export const now_mysql = (): string => from_utc_to_myql(to_utc(new Date()));

// "2026-11-23 14:05:00" (UTC, as stored) -> Date
export const from_stored_datetime = (value: string): Date => new Date(String(value).replace(' ', 'T') + 'Z');

export const lookup_iduser = async (username: string): Promise<number | null> => {
	const rows = await run_mysql_query('SELECT iduser FROM users WHERE username = ? LIMIT 1', [username]);
	if (!Array.isArray(rows) || rows.length === 0) return null;
	return rows[0].iduser ?? null;
};

export const row_to_state = (row: any): IItemState => ({
	step: Number(row.step) || 0,
	due_day: String(row.due_day),
	miss_count: Number(row.miss_count) || 0,
	correct_count: Number(row.correct_count) || 0,
	answer_count: Number(row.answer_count) || 0,
	first_correct: Number(row.first_correct) === 1,
});

// Every stored state for one student in one course, keyed by item id.
export const load_states = async (iduser: number, course: string): Promise<Map<string, IItemState>> => {
	const rows = await run_mysql_query(
		`SELECT item_id, step, due_day, miss_count, correct_count, answer_count, first_correct
			FROM study_item_states WHERE iduser = ? AND course = ?`,
		[iduser, course]);
	const states = new Map<string, IItemState>();
	for (const row of Array.isArray(rows) ? rows : []) states.set(row.item_id, row_to_state(row));
	return states;
};

const save_state = async (iduser: number, item: IStudyItem, state: IItemState, at: string): Promise<void> => {
	await run_mysql_query(
		`INSERT INTO study_item_states
			(iduser, item_id, course, chapter, step, due_day, miss_count, correct_count, answer_count, first_correct, first_answer, last_answer)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			ON DUPLICATE KEY UPDATE
				course = VALUES(course), chapter = VALUES(chapter), step = VALUES(step), due_day = VALUES(due_day),
				miss_count = VALUES(miss_count), correct_count = VALUES(correct_count),
				answer_count = VALUES(answer_count), last_answer = VALUES(last_answer)`,
		[iduser, item.id, item.course, item.folder, state.step, state.due_day, state.miss_count,
			state.correct_count, state.answer_count, state.first_correct ? 1 : 0, at, at]);
};

export interface IRecordAnswer {
	iduser: number;
	item: IStudyItem;
	setting: StudySetting;
	response: string;
	correct: boolean;
	// False for a missed item asked again later in the same session.
	first_try: boolean;
	// The review this answer belongs to (setting 'review').
	idreview?: number | null;
	when?: Date;
}

/*
	Log one answer and move the item's per-item state. Returns the new state
	and the stored time of the answer.
*/
export const record_answer = async (a: IRecordAnswer): Promise<{ state: IItemState; at: string }> => {
	const when = a.when ?? new Date();
	const at = from_utc_to_myql(to_utc(when));
	const today = studyDay(when);

	await run_mysql_query(
		`INSERT INTO study_answers
			(iduser, item_id, course, chapter, setting, idreview, response, correct, first_try, answer_datetime)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[a.iduser, a.item.id, a.item.course, a.item.folder, a.setting, a.idreview ?? null,
			String(a.response ?? '').slice(0, MAX_RESPONSE_LENGTH), a.correct ? 1 : 0, a.first_try ? 1 : 0, at]);

	const rows = await run_mysql_query(
		`SELECT step, due_day, miss_count, correct_count, answer_count, first_correct
			FROM study_item_states WHERE iduser = ? AND item_id = ?`,
		[a.iduser, a.item.id]);
	const existing = Array.isArray(rows) && rows.length > 0 ? row_to_state(rows[0]) : null;

	const state = applyAnswer(existing, a.correct, today);
	await save_state(a.iduser, a.item, state, at);
	return { state, at };
};


////////////////////////////////////////////////////////////////////////
//  Chapter marks
////////////////////////////////////////////////////////////////////////

const AT = (column: string): string => `DATE_FORMAT(${column}, '%Y-%m-%d %H:%i:%s')`;

const row_to_mark = (row: any): IMarkState => ({
	completedAt: row?.completed_at ?? null,
	passStartedAt: row?.pass_started_at ?? null,
});

// Every stored mark for one student in one course, keyed by elementKey(chapter, element).
export const load_marks = async (iduser: number, course: string): Promise<Map<string, IMarkState>> => {
	const rows = await run_mysql_query(
		`SELECT chapter, element, ${AT('completed_at')} AS completed_at, ${AT('pass_started_at')} AS pass_started_at
			FROM study_marks WHERE iduser = ? AND course = ?`,
		[iduser, course]);
	const marks = new Map<string, IMarkState>();
	for (const row of Array.isArray(rows) ? rows : []) marks.set(elementKey(row.chapter, row.element), row_to_mark(row));
	return marks;
};

const load_mark = async (iduser: number, course: string, chapter: string, element: MarkElement): Promise<IMarkState> => {
	const rows = await run_mysql_query(
		`SELECT ${AT('completed_at')} AS completed_at, ${AT('pass_started_at')} AS pass_started_at
			FROM study_marks WHERE iduser = ? AND course = ? AND chapter = ? AND element = ?`,
		[iduser, course, chapter, element]);
	return row_to_mark(Array.isArray(rows) ? rows[0] : null);
};

const save_mark = async (iduser: number, course: string, chapter: string, element: MarkElement, mark: IMarkState): Promise<void> => {
	await run_mysql_query(
		`INSERT INTO study_marks (iduser, course, chapter, element, completed_at, pass_started_at)
			VALUES (?, ?, ?, ?, ?, ?)
			ON DUPLICATE KEY UPDATE completed_at = VALUES(completed_at), pass_started_at = VALUES(pass_started_at)`,
		[iduser, course, chapter, element, mark.completedAt, mark.passStartedAt]);
};

// Latest correct level answer per item (stored datetime), for level passes.
export const load_last_correct = async (iduser: number, course: string, chapter?: string): Promise<Map<string, string>> => {
	const rows = await run_mysql_query(
		`SELECT item_id, ${AT('MAX(answer_datetime)')} AS at FROM study_answers
			WHERE iduser = ? AND course = ? AND setting IN ('level1', 'level2') AND correct = 1${chapter ? ' AND chapter = ?' : ''}
			GROUP BY item_id`,
		chapter ? [iduser, course, chapter] : [iduser, course]);
	const last = new Map<string, string>();
	for (const row of Array.isArray(rows) ? rows : []) last.set(row.item_id, row.at);
	return last;
};

// Items missed on their most recent first try in a level or review.
export const load_missed = async (iduser: number, course: string): Promise<Set<string>> => {
	const rows = await run_mysql_query(
		`SELECT idanswer, item_id, correct, first_try, ${AT('answer_datetime')} AS at FROM study_answers
			WHERE iduser = ? AND course = ? AND setting IN ('level1', 'level2', 'review') AND first_try = 1`,
		[iduser, course]);
	return missedLastTime(Array.isArray(rows) ? rows : []);
};

/*
	After a level answer: start a pass if none is running, and finish the
	element once every item has been answered correctly since the pass began.
	Returns true when this answer finished it.
*/
export const advance_level_pass = async (
	index: ICourseIndex, iduser: number, item: IStudyItem, setting: StudySetting, correct: boolean, at: string,
): Promise<boolean> => {
	if (setting !== 'level1' && setting !== 'level2') return false;
	const element = elementOfItem(item.kind);
	if (elementOfLevel(setting as LevelKind) !== element) return false;
	const chapter = index.chapters.find((c) => c.folder === item.folder);
	if (!chapter) return false;

	const mark = await load_mark(iduser, index.course, chapter.folder, element);
	const pass = activePassStart(mark.passStartedAt, storedDay(at)) ?? at;

	if (correct) {
		const ids = elementItemIds(chapter, element);
		const last = await load_last_correct(iduser, index.course, chapter.folder);
		if (passDoneItems(ids, last, pass).length >= ids.length) {
			await save_mark(iduser, index.course, chapter.folder, element, { completedAt: at, passStartedAt: null });
			return true;
		}
	}
	if (pass !== mark.passStartedAt) {
		await save_mark(iduser, index.course, chapter.folder, element, { completedAt: mark.completedAt, passStartedAt: pass });
	}
	return false;
};


////////////////////////////////////////////////////////////////////////
//  Reviews
////////////////////////////////////////////////////////////////////////

export interface IStoredReview {
	idreview: number;
	iduser: number;
	course: string;
	created_at: string;
	// item_id -> its chapter and element
	items: Map<string, { chapter: string; element: MarkElement }>;
}

// Store a new review and the items it asks. Returns its id.
export const create_review = async (iduser: number, course: string, groups: IReviewGroup[]): Promise<number> => {
	const result = await run_mysql_query(
		'INSERT INTO study_reviews (iduser, course, created_at) VALUES (?, ?, ?)',
		[iduser, course, now_mysql()]);
	const idreview = Number(result?.insertId);
	const rows = groups.flatMap((g) => g.ids.map((id) => [idreview, id, g.folder, g.element]));
	if (rows.length > 0) {
		await run_mysql_query('INSERT INTO study_review_items (idreview, item_id, chapter, element) VALUES ?', [rows]);
	}
	return idreview;
};

// One of the student's own reviews, or null.
export const load_review = async (idreview: number, iduser: number): Promise<IStoredReview | null> => {
	const rows = await run_mysql_query(
		`SELECT idreview, iduser, course, ${AT('created_at')} AS created_at FROM study_reviews WHERE idreview = ? AND iduser = ?`,
		[idreview, iduser]);
	if (!Array.isArray(rows) || rows.length === 0) return null;
	const itemRows = await run_mysql_query('SELECT item_id, chapter, element FROM study_review_items WHERE idreview = ?', [idreview]);
	const items = new Map<string, { chapter: string; element: MarkElement }>();
	for (const row of Array.isArray(itemRows) ? itemRows : []) items.set(row.item_id, { chapter: row.chapter, element: row.element });
	return { ...rows[0], idreview: Number(rows[0].idreview), iduser: Number(rows[0].iduser), items };
};

/*
	After a correct review answer: once every item of that element in the
	review has been answered correctly in it, the element is finished again
	(green). Returns true only for the answer that does it, once per review.
*/
export const advance_review = async (review: IStoredReview, item: IStudyItem, at: string): Promise<boolean> => {
	const entry = review.items.get(item.id);
	if (!entry) return false;
	const ids = Array.from(review.items.entries())
		.filter(([, v]) => v.chapter === entry.chapter && v.element === entry.element)
		.map(([id]) => id);

	const rows = await run_mysql_query(
		'SELECT DISTINCT item_id FROM study_answers WHERE idreview = ? AND iduser = ? AND correct = 1',
		[review.idreview, review.iduser]);
	const right = new Set((Array.isArray(rows) ? rows : []).map((r: any) => r.item_id));
	if (!ids.every((id) => right.has(id))) return false;

	const result = await run_mysql_query(
		`UPDATE study_marks SET completed_at = ?
			WHERE iduser = ? AND course = ? AND chapter = ? AND element = ? AND (completed_at IS NULL OR completed_at < ?)`,
		[at, review.iduser, review.course, entry.chapter, entry.element, review.created_at]);
	return Number(result?.affectedRows) > 0;
};


////////////////////////////////////////////////////////////////////////
//  Admin: rebuilding marks, moving history
////////////////////////////////////////////////////////////////////////

/*
	Rebuild study_marks from the answer log's level answers, for every student
	or one. Run once when marks were introduced (see /api/sql in app.ts); safe
	to run again. A finish from a review is kept when it is later than what
	the level answers give.
*/
export const rebuild_study_marks = async (iduser?: number): Promise<{ students: number; marks: number }> => {
	const index = getStudyIndex();
	const rows = await run_mysql_query(
		`SELECT iduser, course, chapter, setting, item_id, correct, ${AT('answer_datetime')} AS at FROM study_answers
			WHERE setting IN ('level1', 'level2')${typeof iduser === 'number' ? ' AND iduser = ?' : ''}
			ORDER BY iduser ASC, answer_datetime ASC, idanswer ASC`,
		typeof iduser === 'number' ? [iduser] : []);

	const groups = new Map<string, { iduser: number; course: string; chapter: string; element: MarkElement; answers: ILevelAnswer[] }>();
	for (const row of Array.isArray(rows) ? rows : []) {
		const element = elementOfLevel(row.setting as LevelKind);
		const key = `${row.iduser}|${row.course}|${elementKey(row.chapter, element)}`;
		let group = groups.get(key);
		if (!group) {
			group = { iduser: Number(row.iduser), course: row.course, chapter: row.chapter, element, answers: [] };
			groups.set(key, group);
		}
		group.answers.push({ item_id: row.item_id, correct: Number(row.correct) === 1, at: row.at });
	}

	const values: any[][] = [];
	const students = new Set<number>();
	for (const g of groups.values()) {
		const chapter = index.courses.get(g.course)?.chapters.find((c) => c.folder === g.chapter);
		if (!chapter) continue;
		const state = replayLevelPasses(g.answers, elementItemIds(chapter, g.element));
		if (!state.completedAt && !state.passStartedAt) continue;
		values.push([g.iduser, g.course, g.chapter, g.element, state.completedAt, state.passStartedAt]);
		students.add(g.iduser);
	}

	for (let i = 0; i < values.length; i += 500) {
		await run_mysql_query(
			`INSERT INTO study_marks (iduser, course, chapter, element, completed_at, pass_started_at) VALUES ?
				ON DUPLICATE KEY UPDATE
					completed_at = CASE
						WHEN VALUES(completed_at) IS NULL THEN completed_at
						WHEN completed_at IS NULL OR VALUES(completed_at) > completed_at THEN VALUES(completed_at)
						ELSE completed_at END,
					pass_started_at = VALUES(pass_started_at)`,
			[values.slice(i, i + 500)]);
	}
	return { students: students.size, marks: values.length };
};

/*
	Move every dated study row of one user back `days` days (forward when
	`days` is negative): answers, marks, reviews and per-item state. Used by
	an admin, on their own data only, to see marks age without waiting.
	Callers moving forward check newest_study_activity first, so nothing
	lands in the future.
*/
export const shift_study_history = async (iduser: number, days: number): Promise<{ answers: number; marks: number; reviews: number; states: number }> => {
	const affected = (result: any): number => Number(result?.affectedRows) || 0;
	const answers = await run_mysql_query(
		'UPDATE study_answers SET answer_datetime = DATE_SUB(answer_datetime, INTERVAL ? DAY) WHERE iduser = ?',
		[days, iduser]);
	const marks = await run_mysql_query(
		`UPDATE study_marks SET completed_at = DATE_SUB(completed_at, INTERVAL ? DAY),
				pass_started_at = DATE_SUB(pass_started_at, INTERVAL ? DAY)
			WHERE iduser = ?`,
		[days, days, iduser]);
	const reviews = await run_mysql_query(
		'UPDATE study_reviews SET created_at = DATE_SUB(created_at, INTERVAL ? DAY) WHERE iduser = ?',
		[days, iduser]);
	const states = await run_mysql_query(
		`UPDATE study_item_states SET
				due_day = DATE_FORMAT(DATE_SUB(STR_TO_DATE(due_day, '%Y-%m-%d'), INTERVAL ? DAY), '%Y-%m-%d'),
				first_answer = DATE_SUB(first_answer, INTERVAL ? DAY),
				last_answer = DATE_SUB(last_answer, INTERVAL ? DAY)
			WHERE iduser = ?`,
		[days, days, days, iduser]);
	return { answers: affected(answers), marks: affected(marks), reviews: affected(reviews), states: affected(states) };
};

// The newest stored datetime in one user's answers, marks and reviews, or null with none.
export const newest_study_activity = async (iduser: number): Promise<string | null> => {
	const rows = await run_mysql_query(
		`SELECT ${AT('MAX(at)')} AS newest FROM (
				SELECT MAX(answer_datetime) AS at FROM study_answers WHERE iduser = ?
				UNION ALL SELECT MAX(completed_at) FROM study_marks WHERE iduser = ?
				UNION ALL SELECT MAX(pass_started_at) FROM study_marks WHERE iduser = ?
				UNION ALL SELECT MAX(created_at) FROM study_reviews WHERE iduser = ?
			) newest_rows`,
		[iduser, iduser, iduser, iduser]);
	return Array.isArray(rows) && rows[0]?.newest ? String(rows[0].newest) : null;
};

/*
	Rebuild every stored state for one student from their answer log. Used
	after importing old quiz answers, whose dates are earlier than anything
	already scheduled.
*/
export const recompute_states_for_user = async (iduser: number): Promise<number> => {
	const index = getStudyIndex();
	const rows = await run_mysql_query(
		`SELECT item_id, correct, DATE_FORMAT(answer_datetime, '%Y-%m-%d %H:%i:%s') AS at
			FROM study_answers WHERE iduser = ? ORDER BY answer_datetime ASC, idanswer ASC`,
		[iduser]);

	const byItem = new Map<string, { correct: boolean; day: string; at: string }[]>();
	for (const row of Array.isArray(rows) ? rows : []) {
		if (!byItem.has(row.item_id)) byItem.set(row.item_id, []);
		byItem.get(row.item_id)?.push({ correct: Number(row.correct) === 1, day: studyDay(from_stored_datetime(row.at)), at: row.at });
	}

	let saved = 0;
	for (const [item_id, answers] of byItem) {
		const item = index.items.get(item_id);
		const state = recomputeItemState(answers);
		if (!item || !state) continue;
		await run_mysql_query(
			`INSERT INTO study_item_states
				(iduser, item_id, course, chapter, step, due_day, miss_count, correct_count, answer_count, first_correct, first_answer, last_answer)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
				ON DUPLICATE KEY UPDATE
					step = VALUES(step), due_day = VALUES(due_day), miss_count = VALUES(miss_count),
					correct_count = VALUES(correct_count), answer_count = VALUES(answer_count),
					first_correct = VALUES(first_correct), first_answer = VALUES(first_answer), last_answer = VALUES(last_answer)`,
			[iduser, item.id, item.course, item.folder, state.step, state.due_day, state.miss_count, state.correct_count,
				state.answer_count, state.first_correct ? 1 : 0, answers[0].at, answers[answers.length - 1].at]);
		saved += 1;
	}
	return saved;
};


////////////////////////////////////////////////////////////////////////
//  Matching answers from older tools to study items
////////////////////////////////////////////////////////////////////////

const normalize_page = (page: string): string => String(page ?? '').replace(/^\/?(pages\/)?/, '').replace(/\.md$/, '');

const LIVE_TERM_PROMPT_RE = /^What is the definition of "(.+)"\?$/;

/*
	Find the study item behind a question shown by an older tool -- the
	practice quiz's quizviews rows, or a live class quiz -- from the page it was
	on and its prompt. Live quizzes also ask terms as 'What is the definition
	of "X"?' (see LiveQuizInstructor.tsx). Returns null when nothing matches.
*/
export const find_item_by_prompt = (page: string, prompt: string): { item: IStudyItem; direction?: 'definition' } | null => {
	const index = getStudyIndex();
	const slug = normalize_page(page);
	const text = String(prompt ?? '').trim();

	for (const course of index.courses.values()) {
		const chapter = course.chapters.find((c) => c.slug === slug || c.slug === `${slug}/index`);
		if (!chapter) continue;

		for (const id of chapter.questionIds) {
			const item = course.items[id];
			if (item && (item.prompt ?? '').trim() === text) return { item };
		}

		const term = text.match(LIVE_TERM_PROMPT_RE);
		if (term) {
			const item = course.items[termItemId(chapter.folder, term[1])];
			if (item) return { item, direction: 'definition' };
		}
	}
	return null;
};

/*
	Also log a live class quiz answer to the answer log. Best effort: the live
	quiz keeps its own tables and must never fail because of this.
*/
export const record_live_answer = async (username: string, page: string, prompt: string, response: string, correct: boolean): Promise<void> => {
	try {
		const match = find_item_by_prompt(page, prompt);
		if (match === null) return;
		const iduser = await lookup_iduser(username);
		if (iduser === null) return;
		await record_answer({
			iduser,
			item: match.item,
			setting: 'live',
			response,
			// The live quiz already judged the answer against its own frozen deck.
			correct,
			first_try: true,
		});
	} catch (e) {
		console.error('record_live_answer failed', e);
	}
};
