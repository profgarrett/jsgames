/*
	Study marks: how fresh each chapter element is, and what a review asks.

	Every chapter has up to two elements: its terms (the Definitions level)
	and its practice questions (the Multiple choice level). An element is
	finished when every item in it has been answered correctly in one pass of
	its level, or every item of it in one review. Its mark comes from how many
	days ago that was:

		never finished   black ("Not done")   do the level
		0-6 days         green                not reviewed
		7-13 days        light green          reviewed: 5 random items
		14-20 days       red                  reviewed: 10 random items
		21+ days         black ("Redo")       the whole level again

	A review also asks every item of the element that was missed on its most
	recent first try. Days are Eastern calendar days, so marks change at
	midnight.

	Pure functions only (randomness is injectable); src/server/studyStore.ts
	does the reading and writing. Nothing here is a grade or a deadline.
*/
import { studyDay, addDays } from './studySchedule';

export type MarkElement = 'terms' | 'questions';
export const MARK_ELEMENTS: MarkElement[] = ['terms', 'questions'];

export const ELEMENT_LABELS: Record<MarkElement, string> = {
	terms: 'Definitions',
	questions: 'Multiple choice',
};

// 'expired' is shown black, like 'none', but means "finished once, redo it".
export type Mark = 'none' | 'green' | 'light' | 'red' | 'expired';
export type ReviewMark = 'light' | 'red';

export const LIGHT_AFTER_DAYS = 7;
export const RED_AFTER_DAYS = 14;
export const EXPIRED_AFTER_DAYS = 21;

// Random items a review asks per element, on top of the ones missed last time.
export const REVIEW_ITEMS: Record<ReviewMark, number> = { light: 5, red: 10 };

export type LevelKind = 'level1' | 'level2';

export const elementOfLevel = (kind: LevelKind): MarkElement => (kind === 'level1' ? 'terms' : 'questions');
export const levelOfElement = (element: MarkElement): LevelKind => (element === 'terms' ? 'level1' : 'level2');
export const elementOfItem = (kind: 'term' | 'question'): MarkElement => (kind === 'term' ? 'terms' : 'questions');

// Map key for one element of one chapter.
export const elementKey = (folder: string, element: MarkElement): string => `${folder}|${element}`;

// "2026-11-23 14:05:00" (UTC, as stored) -> its Eastern study day, "2026-11-23".
export const storedDay = (at: string): string => studyDay(new Date(String(at).replace(' ', 'T') + 'Z'));

// Whole days from one "YYYY-MM-DD" to another.
export const daysBetween = (from: string, to: string): number => {
	const [y1, m1, d1] = from.split('-').map(Number);
	const [y2, m2, d2] = to.split('-').map(Number);
	return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};

// The mark for an element last finished at `completedAt` (stored datetime, or null).
export const markOf = (completedAt: string | null | undefined, today: string): Mark => {
	if (!completedAt) return 'none';
	const age = daysBetween(storedDay(completedAt), today);
	if (age < LIGHT_AFTER_DAYS) return 'green';
	if (age < RED_AFTER_DAYS) return 'light';
	if (age < EXPIRED_AFTER_DAYS) return 'red';
	return 'expired';
};

// Finished recently enough to count: green, light green or red.
export const isFinished = (mark: Mark): boolean => mark === 'green' || mark === 'light' || mark === 'red';

export const needsReview = (mark: Mark): mark is ReviewMark => mark === 'light' || mark === 'red';

// The day the mark next changes, and to what; null when it will not change by itself.
export const nextMarkChange = (completedAt: string | null | undefined, today: string): { day: string; mark: Mark } | null => {
	if (!completedAt) return null;
	const done = storedDay(completedAt);
	const steps: [number, Mark][] = [[LIGHT_AFTER_DAYS, 'light'], [RED_AFTER_DAYS, 'red'], [EXPIRED_AFTER_DAYS, 'expired']];
	for (const [days, mark] of steps) {
		const day = addDays(done, days);
		if (day > today) return { day, mark };
	}
	return null;
};

/*
	The start of the level pass still in progress, or null. A pass that has
	not been finished within EXPIRED_AFTER_DAYS lapses, like a mark does: the
	next answer starts a fresh one.
*/
export const activePassStart = (passStartedAt: string | null | undefined, today: string): string | null => {
	if (!passStartedAt) return null;
	return daysBetween(storedDay(passStartedAt), today) < EXPIRED_AFTER_DAYS ? passStartedAt : null;
};

// Items answered correctly in the level since the pass began, given each item's latest correct level answer.
export const passDoneItems = (itemIds: string[], lastCorrectAt: Map<string, string>, passStart: string | null): string[] => {
	if (!passStart) return [];
	return itemIds.filter((id) => (lastCorrectAt.get(id) ?? '') >= passStart);
};

export interface IMarkState {
	completedAt: string | null;
	passStartedAt: string | null;
}

export interface ILevelAnswer {
	item_id: string;
	correct: boolean;
	// Stored datetime, "YYYY-MM-DD HH:MM:SS" UTC.
	at: string;
}

/*
	Replay one element's level answers, oldest first, into its mark state.
	The same rules the server applies answer by answer: the first answer with
	no pass running starts one; the pass finishes once every item has been
	answered correctly since it began; a pass lapses after EXPIRED_AFTER_DAYS.
	Used to build marks from history.
*/
export const replayLevelPasses = (answers: ILevelAnswer[], itemIds: string[], start: IMarkState = { completedAt: null, passStartedAt: null }): IMarkState => {
	const items = new Set(itemIds);
	let completedAt = start.completedAt;
	let passStart: string | null = start.passStartedAt;
	let done = new Set<string>();

	for (const a of answers) {
		if (!items.has(a.item_id)) continue;
		if (passStart && activePassStart(passStart, storedDay(a.at)) === null) passStart = null;
		if (!passStart) {
			passStart = a.at;
			done = new Set();
		}
		if (a.correct) done.add(a.item_id);
		if (items.size > 0 && done.size === items.size) {
			completedAt = a.at;
			passStart = null;
			done = new Set();
		}
	}
	return { completedAt, passStartedAt: passStart };
};

export interface IFirstTryAnswer {
	item_id: string;
	correct: boolean | number;
	first_try: boolean | number;
	at: string;
	idanswer?: number;
}

// Items whose most recent first-try answer was wrong. Retries later in the same session don't count.
export const missedLastTime = (answers: IFirstTryAnswer[]): Set<string> => {
	const latest = new Map<string, IFirstTryAnswer>();
	for (const a of answers) {
		if (!Number(a.first_try)) continue;
		const seen = latest.get(a.item_id);
		const newer = !seen || a.at > seen.at || (a.at === seen.at && (a.idanswer ?? 0) > (seen.idanswer ?? 0));
		if (newer) latest.set(a.item_id, a);
	}
	const missed = new Set<string>();
	for (const [id, a] of latest) if (!Number(a.correct)) missed.add(id);
	return missed;
};

const shuffled = <T>(items: T[], random: () => number): T[] => {
	const copy = items.slice();
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
};

export interface IReviewElement {
	folder: string;
	element: MarkElement;
	mark: ReviewMark;
	itemIds: string[];
}

export interface IReviewGroup extends IReviewElement {
	// Item ids to ask, in order.
	ids: string[];
	// How many of them were missed last time.
	missed: number;
}

// How many items a review of this element asks.
export const reviewSize = (itemIds: string[], mark: ReviewMark, missed: Set<string>): { total: number; missed: number } => {
	const missedCount = itemIds.filter((id) => missed.has(id)).length;
	const others = Math.min(REVIEW_ITEMS[mark], itemIds.length - missedCount);
	return { total: missedCount + others, missed: missedCount };
};

/*
	The items a review asks, one group per element, in the order given:
	everything missed last time plus REVIEW_ITEMS[mark] others at random,
	shuffled together.
*/
export const selectReviewItems = (elements: IReviewElement[], missed: Set<string>, random: () => number = Math.random): IReviewGroup[] =>
	elements.map((el) => {
		const wrong = el.itemIds.filter((id) => missed.has(id));
		const others = shuffled(el.itemIds.filter((id) => !missed.has(id)), random).slice(0, REVIEW_ITEMS[el.mark]);
		return { ...el, ids: shuffled([...wrong, ...others], random), missed: wrong.length };
	});
