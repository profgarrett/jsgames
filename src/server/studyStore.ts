/*
	Database reads and writes for the study system: the answer log
	(study_answers) and the stored review schedule (study_item_states). See
	sql/sql29.js for the tables and src/shared/studySchedule.ts for the rules.

	Every answer, from any setting, goes through record_answer(), so the log
	and the schedule can never disagree about what happened.
*/
import { run_mysql_query, to_utc, from_utc_to_myql } from './mysql';
import { getStudyIndex } from './studyIndex';
import { termItemId } from './../shared/courseContent';
import { IItemState, applyAnswer, recomputeItemState, studyDay, weekStartDay } from './../shared/studySchedule';
import { IStudyItem, StudySetting } from './../shared/studyPlan';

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
	when?: Date;
}

/*
	Log one answer and move the item along its schedule. Returns the new state.
*/
export const record_answer = async (a: IRecordAnswer): Promise<IItemState> => {
	const when = a.when ?? new Date();
	const at = from_utc_to_myql(to_utc(when));
	const today = studyDay(when);
	const review_week = a.setting === 'old_terms' || a.setting === 'new_terms' ? weekStartDay(today) : null;

	await run_mysql_query(
		`INSERT INTO study_answers
			(iduser, item_id, course, chapter, setting, review_week, response, correct, first_try, answer_datetime)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		[a.iduser, a.item.id, a.item.course, a.item.folder, a.setting, review_week,
			String(a.response ?? '').slice(0, MAX_RESPONSE_LENGTH), a.correct ? 1 : 0, a.first_try ? 1 : 0, at]);

	const rows = await run_mysql_query(
		`SELECT step, due_day, miss_count, correct_count, answer_count, first_correct
			FROM study_item_states WHERE iduser = ? AND item_id = ?`,
		[a.iduser, a.item.id]);
	const existing = Array.isArray(rows) && rows.length > 0 ? row_to_state(rows[0]) : null;

	const state = applyAnswer(existing, a.correct, today);
	await save_state(a.iduser, a.item, state, at);
	return state;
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
