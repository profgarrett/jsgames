/*
	Review schedule rules for the study system. Pure functions only, shared by
	the server (which stores the schedule) and the tests.

	Rules (see the Unified Tutorial System Plan, "Review"):

	1. An item enters a student's schedule the first time they answer it, in a
	   level or a review.
	2. A correct answer on a due item moves it one step: 1, 3, 7, 14, then 30
	   days. After that it stays at 30 days.
	3. An answer to an item that is not yet due is logged but does not move it
	   forward. A miss always sends it back to 1 day.
	4. Every answer is written to the answer log, so the schedule can be
	   recomputed (recomputeItemState) or the algorithm replaced later.

	"Due" means scheduled for review, never a deadline. Days are whole calendar
	days in Eastern time, written "YYYY-MM-DD" so they compare as strings.
*/

export const REVIEW_STEPS_DAYS = [1, 3, 7, 14, 30];

// An item is "strong" once it has reached the 7-day step and is not overdue.
export const STRONG_STEP_INDEX = REVIEW_STEPS_DAYS.indexOf(7);

// Missed this many times: link the student back to the passage, and list the
// item for the instructor as one that may need rewording.
export const STUBBORN_MISS_COUNT = 4;

export const STUDY_TIME_ZONE = 'America/New_York';

export interface IItemState {
	// Index into REVIEW_STEPS_DAYS.
	step: number;
	// Next review day, "YYYY-MM-DD".
	due_day: string;
	miss_count: number;
	correct_count: number;
	answer_count: number;
	// Whether the very first answer to this item was correct. Drives the
	// first-try scores students see.
	first_correct: boolean;
}

const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
	timeZone: STUDY_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

// The Eastern-time calendar day of an instant: "2026-11-23".
export const studyDay = (when: Date = new Date()): string => {
	const parts = DAY_FORMAT.formatToParts(when);
	const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
	return `${get('year')}-${get('month')}-${get('day')}`;
};

// "2026-11-23" + 3 -> "2026-11-26". Pure calendar arithmetic, no time zone.
export const addDays = (day: string, days: number): string => {
	const [y, m, d] = day.split('-').map(Number);
	const dt = new Date(Date.UTC(y, m - 1, d + days));
	return dt.toISOString().slice(0, 10);
};

// Monday of the calendar week holding `day`. Keys a weekly review, so "this
// week's review" means the same thing however the course hub is edited.
export const weekStartDay = (day: string): string => {
	const [y, m, d] = day.split('-').map(Number);
	const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
	const sinceMonday = (weekday + 6) % 7;
	return addDays(day, -sinceMonday);
};

export const isDue = (state: IItemState | null | undefined, today: string): boolean =>
	Boolean(state) && (state as IItemState).due_day <= today;

export const isOverdue = (state: IItemState | null | undefined, today: string): boolean =>
	Boolean(state) && (state as IItemState).due_day < today;

export const isStrong = (state: IItemState | null | undefined, today: string): boolean =>
	Boolean(state) && (state as IItemState).step >= STRONG_STEP_INDEX && !isOverdue(state, today);

export const isStubborn = (state: IItemState | null | undefined): boolean =>
	Boolean(state) && (state as IItemState).miss_count >= STUBBORN_MISS_COUNT;

/*
	The new state after one answer on `today`. `state` is null for an item the
	student has never answered. Returns a new object; the input is not changed.
*/
export const applyAnswer = (state: IItemState | null | undefined, correct: boolean, today: string): IItemState => {
	if (!state) {
		return {
			step: 0,
			due_day: addDays(today, REVIEW_STEPS_DAYS[0]),
			miss_count: correct ? 0 : 1,
			correct_count: correct ? 1 : 0,
			answer_count: 1,
			first_correct: correct,
		};
	}

	const next: IItemState = {
		...state,
		answer_count: state.answer_count + 1,
		correct_count: state.correct_count + (correct ? 1 : 0),
	};

	if (!correct) {
		next.step = 0;
		next.due_day = addDays(today, REVIEW_STEPS_DAYS[0]);
		next.miss_count = state.miss_count + 1;
		return next;
	}

	if (isDue(state, today)) {
		next.step = Math.min(state.step + 1, REVIEW_STEPS_DAYS.length - 1);
		next.due_day = addDays(today, REVIEW_STEPS_DAYS[next.step]);
	}

	return next;
};

/*
	Rebuild an item's state from its logged answers, oldest first. Used when
	old answers are imported, or if the rules above ever change.
*/
export const recomputeItemState = (answers: { correct: boolean; day: string }[]): IItemState | null => {
	let state: IItemState | null = null;
	for (const answer of answers) state = applyAnswer(state, answer.correct, answer.day);
	return state;
};
