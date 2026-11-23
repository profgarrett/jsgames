/*
	Study system logic that does not touch the database: which items a study
	session holds, how each item is asked as a multiple-choice question, how an
	answer is checked, and the per-chapter summary the dashboard shows.

	Everything here is pure (randomness is injectable) so it is unit tested
	directly; src/server/app_study.ts does the reading and writing.

	Everything in the study system is optional and self-study. Nothing here is
	a grade or a deadline: grades live in the LMS.
*/
import { IHubChapter, IHubWeek } from './courseContent';
import { IItemState, isDue, isStrong, isStubborn } from './studySchedule';

export type StudyItemKind = 'term' | 'question';

export interface IStudyItem {
	id: string;
	kind: StudyItemKind;
	course: string;
	// Lesson folder, "ais09-fraud-techniques".
	folder: string;
	// "course_ais/ais09-fraud-techniques/index"
	chapterSlug: string;
	// Terms
	term?: string;
	definition?: string;
	// Practice questions: answers[0] is the correct one.
	prompt?: string;
	answers?: string[];
}

export interface IStudyChapter extends IHubChapter {
	termIds: string[];
	questionIds: string[];
}

export interface IExamPage {
	slug: string;
	title: string;
	folders: string[];
}

export interface ICourseIndex {
	course: string;
	title: string;
	weeks: IHubWeek[];
	chapters: IStudyChapter[];
	items: Record<string, IStudyItem>;
	exams: IExamPage[];
}

// Level 1 and 2 are per chapter; the other three are course-wide reviews.
export type StudySessionKind = 'level1' | 'level2' | 'daily' | 'old_terms' | 'new_terms';
export const SESSION_KINDS: StudySessionKind[] = ['level1', 'level2', 'daily', 'old_terms', 'new_terms'];

// Where an answer came from, as stored in the answer log.
export type StudySetting = StudySessionKind | 'practice' | 'live';
export const STUDY_SETTINGS: StudySetting[] = [...SESSION_KINDS, 'practice', 'live'];

export const SESSION_LABELS: Record<StudySessionKind, string> = {
	level1: 'Definitions',
	level2: 'Multiple choice',
	daily: 'Daily review',
	old_terms: 'Old term review',
	new_terms: 'New term refreshing',
};

// Items per set for levels and the two weekly term reviews, so a long
// chapter (ais09-fraud-techniques has 75 terms) can be done across sittings.
export const SET_SIZE = 25;
// A daily review holds at most this many items, roughly 15 minutes.
export const DAILY_CAP = 60;
// Used for the dashboard's time estimates.
export const SECONDS_PER_ITEM = 15;

// Options on a term question: the right answer plus up to this many others.
export const TERM_DISTRACTORS = 3;

export const estimateMinutes = (items: number): number =>
	items <= 0 ? 0 : Math.max(1, Math.ceil((items * SECONDS_PER_ITEM) / 60));

const shuffled = <T>(items: T[], random: () => number): T[] => {
	const copy = items.slice();
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
};

const answeredCorrectly = (state: IItemState | undefined): boolean => Boolean(state) && (state as IItemState).correct_count > 0;


////////////////////////////////////////////////////////////////////////
//  Choosing session items
////////////////////////////////////////////////////////////////////////

export interface ISessionInput {
	index: ICourseIndex;
	states: Map<string, IItemState>;
	today: string;
	// Current hub week (see currentWeekIndex); -1 when the hub has no weeks.
	weekIndex: number;
	// Level sessions: the lesson folder.
	chapter?: string;
	// New term refreshing: terms already answered correctly in this week's refresh.
	refreshedThisWeek?: Set<string>;
	random?: () => number;
}

export interface ISessionSelection {
	// Item ids for this set, in the order to ask them.
	ids: string[];
	// Items the session holds in all, this set included.
	total: number;
	// A level the student has already completed: everything again, as practice.
	practiceAll: boolean;
}

const byDueDay = (states: Map<string, IItemState>) => (a: string, b: string): number => {
	const da = states.get(a)?.due_day ?? '';
	const db = states.get(b)?.due_day ?? '';
	return da < db ? -1 : da > db ? 1 : a < b ? -1 : a > b ? 1 : 0;
};

/*
	Which items a session asks, in order. Sets are capped (SET_SIZE, or
	DAILY_CAP for the daily review); asking for the next set re-runs this, and
	anything answered correctly in the meantime has dropped out.
*/
export const selectSessionItems = (kind: StudySessionKind, input: ISessionInput): ISessionSelection => {
	const { index, states, today, weekIndex } = input;
	const random = input.random ?? Math.random;

	if (kind === 'level1' || kind === 'level2') {
		const chapter = index.chapters.find((c) => c.folder === input.chapter);
		if (!chapter) return { ids: [], total: 0, practiceAll: false };

		const all = kind === 'level1' ? chapter.termIds : chapter.questionIds;
		const pending = all.filter((id) => !answeredCorrectly(states.get(id)));

		if (pending.length === 0) {
			// Level complete: practice the whole chapter again, in one go.
			return { ids: shuffled(all, random), total: all.length, practiceAll: all.length > 0 };
		}
		return { ids: shuffled(pending, random).slice(0, SET_SIZE), total: pending.length, practiceAll: false };
	}

	if (kind === 'daily') {
		const due = Object.keys(index.items).filter((id) => isDue(states.get(id), today)).sort(byDueDay(states));
		return { ids: due.slice(0, DAILY_CAP), total: due.length, practiceAll: false };
	}

	const earlier = index.chapters.filter((c) => c.weekIndex >= 0 && c.weekIndex < weekIndex);

	if (kind === 'old_terms') {
		// Terms from earlier weeks' chapters that are due (overdue included).
		const due = earlier.flatMap((c) => c.termIds).filter((id) => isDue(states.get(id), today)).sort(byDueDay(states));
		return { ids: due.slice(0, SET_SIZE), total: due.length, practiceAll: false };
	}

	// new_terms: every term from this week's chapters, plus any earlier term
	// not yet answered correctly, less what this week's refresh already covered.
	const refreshed = input.refreshedThisWeek ?? new Set<string>();
	const current = index.chapters.filter((c) => c.weekIndex === weekIndex && weekIndex >= 0).flatMap((c) => c.termIds);
	const missing = earlier.flatMap((c) => c.termIds).filter((id) => !answeredCorrectly(states.get(id)));
	const ids = [...current, ...missing].filter((id, i, all) => all.indexOf(id) === i && !refreshed.has(id));
	return { ids: ids.slice(0, SET_SIZE), total: ids.length, practiceAll: false };
};


////////////////////////////////////////////////////////////////////////
//  Asking an item
////////////////////////////////////////////////////////////////////////

// 'term': the definition is shown and the student picks the term.
// 'definition': the term is shown and the student picks its definition.
export type TermDirection = 'term' | 'definition';

export interface IStudyQuestion {
	item_id: string;
	kind: StudyItemKind;
	direction?: TermDirection;
	prompt: string;
	options: string[];
	// The correct option's text, for immediate feedback. The server checks
	// every answer itself (checkAnswer); this is never trusted.
	answer: string;
	folder: string;
	chapterSlug: string;
}

/*
	Ask an item as multiple choice. A practice question uses its authored
	answers. A term is asked either way round, with other terms (or their
	definitions) from the same chapter as the wrong answers -- topped up from
	the rest of the course when the chapter has too few terms.
*/
export const buildStudyQuestion = (
	item: IStudyItem,
	index: ICourseIndex,
	random: () => number = Math.random,
	direction?: TermDirection,
): IStudyQuestion => {
	if (item.kind === 'question') {
		const answers = item.answers ?? [];
		return {
			item_id: item.id,
			kind: 'question',
			prompt: item.prompt ?? '',
			options: shuffled(answers.filter((a, i) => answers.indexOf(a) === i), random),
			answer: answers[0] ?? '',
			folder: item.folder,
			chapterSlug: item.chapterSlug,
		};
	}

	const way: TermDirection = direction ?? (random() < 0.5 ? 'term' : 'definition');
	const field = (other: IStudyItem): string => (way === 'term' ? other.term : other.definition) ?? '';
	const right = field(item);

	const chapter = index.chapters.find((c) => c.folder === item.folder);
	const sameChapter = (chapter?.termIds ?? []).filter((id) => id !== item.id);
	const elsewhere = index.chapters.filter((c) => c.folder !== item.folder).flatMap((c) => c.termIds);

	const distractors: string[] = [];
	const seen = new Set<string>([right.toLowerCase()]);
	for (const pool of [shuffled(sameChapter, random), shuffled(elsewhere, random)]) {
		for (const id of pool) {
			if (distractors.length >= TERM_DISTRACTORS) break;
			const other = index.items[id];
			const text = other ? field(other) : '';
			if (!text || seen.has(text.toLowerCase())) continue;
			seen.add(text.toLowerCase());
			distractors.push(text);
		}
	}

	return {
		item_id: item.id,
		kind: 'term',
		direction: way,
		prompt: way === 'term' ? (item.definition ?? '') : (item.term ?? ''),
		options: shuffled([right, ...distractors], random),
		answer: right,
		folder: item.folder,
		chapterSlug: item.chapterSlug,
	};
};

// Whether `response` is the right answer to `item` asked in `direction`.
export const checkAnswer = (item: IStudyItem, response: string, direction?: TermDirection): boolean => {
	const given = (response ?? '').trim();
	if (!given) return false;
	if (item.kind === 'question') return given === (item.answers?.[0] ?? '').trim();
	const right = direction === 'definition' ? item.definition : item.term;
	return given === (right ?? '').trim();
};

// A short label for an item in lists: the term, or the question prompt.
export const itemLabel = (item: IStudyItem): string => (item.kind === 'term' ? (item.term ?? '') : (item.prompt ?? ''));


////////////////////////////////////////////////////////////////////////
//  Dashboard summary
////////////////////////////////////////////////////////////////////////

export type LevelStatus = 'none' | 'not_started' | 'in_progress' | 'complete';

export interface ILevelSummary {
	// Items in the level; 0 when the chapter has no content for it.
	total: number;
	// Answered correctly at least once.
	done: number;
	// Answered at all.
	answered: number;
	// Of the answered items, how many were right on the very first try.
	firstTryCorrect: number;
	status: LevelStatus;
}

export interface IChapterSummary {
	slug: string;
	folder: string;
	title: string;
	module: string;
	week: string;
	weekIndex: number;
	weekDate: string | null;
	isCurrentWeek: boolean;
	definitions: ILevelSummary;
	questions: ILevelSummary;
	// Share of the chapter's terms and questions that are strong, 0..1; null with no items.
	strength: number | null;
	readingMinutes: number;
}

export interface IWeakSpot {
	item_id: string;
	label: string;
	kind: StudyItemKind;
	folder: string;
	chapterSlug: string;
	missCount: number;
	stubborn: boolean;
}

export interface IExamReadiness {
	slug: string;
	title: string;
	strength: number | null;
	items: number;
}

export interface IWeeklyReviewRow {
	review_week: string;
	setting: string;
	item_id: string;
	correct: number | boolean;
	first_try: number | boolean;
}

export interface IWeeklyReviewSummary {
	week: string;
	setting: 'old_terms' | 'new_terms';
	answered: number;
	firstTryCorrect: number;
	firstTryTotal: number;
}

export interface INextStep {
	kind: StudySessionKind;
	chapter?: string;
	chapterTitle?: string;
	label: string;
}

export interface IDashboard {
	course: string;
	title: string;
	today: string;
	weekIndex: number;
	weekLabel: string;
	review: {
		daily: number;
		dailyMinutes: number;
		oldTerms: number;
		oldTermsMinutes: number;
		newTerms: number;
		newTermsMinutes: number;
	};
	nextStep: INextStep | null;
	chapters: IChapterSummary[];
	weakSpots: IWeakSpot[];
	examReadiness: IExamReadiness[];
	weeklyHistory: IWeeklyReviewSummary[];
}

export const summarizeLevel = (ids: string[], states: Map<string, IItemState>): ILevelSummary => {
	let done = 0;
	let answered = 0;
	let firstTryCorrect = 0;
	for (const id of ids) {
		const state = states.get(id);
		if (!state) continue;
		answered += 1;
		if (state.correct_count > 0) done += 1;
		if (state.first_correct) firstTryCorrect += 1;
	}
	const status: LevelStatus = ids.length === 0
		? 'none'
		: done === ids.length ? 'complete' : answered === 0 ? 'not_started' : 'in_progress';
	return { total: ids.length, done, answered, firstTryCorrect, status };
};

export const strengthOf = (ids: string[], states: Map<string, IItemState>, today: string): number | null => {
	if (ids.length === 0) return null;
	return ids.filter((id) => isStrong(states.get(id), today)).length / ids.length;
};

export const summarizeWeeklyReviews = (rows: IWeeklyReviewRow[]): IWeeklyReviewSummary[] => {
	const groups = new Map<string, { week: string; setting: 'old_terms' | 'new_terms'; items: Set<string>; firstTryCorrect: number; firstTryTotal: number }>();
	for (const row of rows) {
		if (row.setting !== 'old_terms' && row.setting !== 'new_terms') continue;
		const key = `${row.review_week}|${row.setting}`;
		let group = groups.get(key);
		if (!group) {
			group = { week: row.review_week, setting: row.setting, items: new Set(), firstTryCorrect: 0, firstTryTotal: 0 };
			groups.set(key, group);
		}
		group.items.add(row.item_id);
		if (Number(row.first_try) === 1) {
			group.firstTryTotal += 1;
			if (Number(row.correct) === 1) group.firstTryCorrect += 1;
		}
	}
	return Array.from(groups.values())
		.map((g) => ({ week: g.week, setting: g.setting, answered: g.items.size, firstTryCorrect: g.firstTryCorrect, firstTryTotal: g.firstTryTotal }))
		.sort((a, b) => (a.week < b.week ? 1 : a.week > b.week ? -1 : a.setting < b.setting ? 1 : -1));
};

export interface IDashboardInput {
	index: ICourseIndex;
	states: Map<string, IItemState>;
	today: string;
	weekIndex: number;
	refreshedThisWeek?: Set<string>;
	readingSecondsByFolder?: Map<string, number>;
	weeklyRows?: IWeeklyReviewRow[];
}

export const summarizeDashboard = (input: IDashboardInput): IDashboard => {
	const { index, states, today, weekIndex } = input;
	const reading = input.readingSecondsByFolder ?? new Map<string, number>();

	const chapters: IChapterSummary[] = index.chapters.map((c) => ({
		slug: c.slug,
		folder: c.folder,
		title: c.title,
		module: c.module,
		week: c.week,
		weekIndex: c.weekIndex,
		weekDate: c.weekDate,
		isCurrentWeek: weekIndex >= 0 && c.weekIndex === weekIndex,
		definitions: summarizeLevel(c.termIds, states),
		questions: summarizeLevel(c.questionIds, states),
		strength: strengthOf([...c.termIds, ...c.questionIds], states, today),
		readingMinutes: Math.round((reading.get(c.folder) ?? 0) / 60),
	}));

	const sessionInput = { index, states, today, weekIndex, refreshedThisWeek: input.refreshedThisWeek, random: () => 0 };
	const daily = selectSessionItems('daily', sessionInput).total;
	const oldTerms = selectSessionItems('old_terms', sessionInput).total;
	const newTerms = selectSessionItems('new_terms', sessionInput).total;

	// Next step: the earliest incomplete level in the current week.
	let nextStep: INextStep | null = null;
	for (const c of chapters.filter((ch) => ch.isCurrentWeek)) {
		if (c.definitions.status === 'not_started' || c.definitions.status === 'in_progress') {
			nextStep = { kind: 'level1', chapter: c.folder, chapterTitle: c.title, label: `${c.title}: definitions` };
			break;
		}
		if (c.questions.status === 'not_started' || c.questions.status === 'in_progress') {
			nextStep = { kind: 'level2', chapter: c.folder, chapterTitle: c.title, label: `${c.title}: multiple choice` };
			break;
		}
	}
	if (!nextStep && daily > 0) nextStep = { kind: 'daily', label: 'Daily review' };

	const weakSpots: IWeakSpot[] = Array.from(states.entries())
		.filter(([id, s]) => s.miss_count > 0 && index.items[id])
		.sort(([a, sa], [b, sb]) => (sb.miss_count - sa.miss_count) || (sa.correct_count - sb.correct_count) || (a < b ? -1 : 1))
		.slice(0, 10)
		.map(([id, s]) => {
			const item = index.items[id];
			return {
				item_id: id,
				label: itemLabel(item),
				kind: item.kind,
				folder: item.folder,
				chapterSlug: item.chapterSlug,
				missCount: s.miss_count,
				stubborn: isStubborn(s),
			};
		});

	const examReadiness: IExamReadiness[] = index.exams.map((exam) => {
		const ids = index.chapters
			.filter((c) => exam.folders.includes(c.folder))
			.flatMap((c) => [...c.termIds, ...c.questionIds]);
		return { slug: exam.slug, title: exam.title, strength: strengthOf(ids, states, today), items: ids.length };
	});

	const week = index.weeks.find((w) => w.index === weekIndex);

	return {
		course: index.course,
		title: index.title,
		today,
		weekIndex,
		weekLabel: week ? week.label : '',
		review: {
			daily,
			dailyMinutes: estimateMinutes(Math.min(daily, DAILY_CAP)),
			oldTerms,
			oldTermsMinutes: estimateMinutes(oldTerms),
			newTerms,
			newTermsMinutes: estimateMinutes(newTerms),
		},
		nextStep,
		chapters,
		weakSpots,
		examReadiness,
		weeklyHistory: summarizeWeeklyReviews(input.weeklyRows ?? []),
	};
};
