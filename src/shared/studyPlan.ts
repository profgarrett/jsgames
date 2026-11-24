/*
	Study system logic that does not touch the database: which items a level
	session holds, how each item is asked as a multiple-choice question, how an
	answer is checked, and the per-chapter summary the dashboard shows.

	Chapter marks (green, light green, red, black) and what a review asks are
	in studyMarks.ts.

	Everything here is pure (randomness is injectable) so it is unit tested
	directly; src/server/app_study.ts does the reading and writing.

	Everything in the study system is optional and self-study. Nothing here is
	a grade or a deadline: grades live in the LMS.
*/
import { IHubChapter } from './courseContent';
import { IItemState, isStubborn } from './studySchedule';
import {
	Mark, MarkElement, ReviewMark, elementKey, elementOfLevel, markOf, isFinished, needsReview, nextMarkChange,
	activePassStart, passDoneItems, reviewSize, storedDay, IMarkState,
} from './studyMarks';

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
	chapters: IStudyChapter[];
	items: Record<string, IStudyItem>;
	exams: IExamPage[];
}


// The two chapter levels. Reviews have their own route (POST /api/study/review).
export type StudySessionKind = 'level1' | 'level2';
export const SESSION_KINDS: StudySessionKind[] = ['level1', 'level2'];

// Where an answer came from, as stored in the answer log. Older rows may also
// hold 'daily', 'old_terms' or 'new_terms' from the weekly reviews this replaced.
export type StudySetting = StudySessionKind | 'review' | 'practice' | 'live';
export const STUDY_SETTINGS: StudySetting[] = [...SESSION_KINDS, 'review', 'practice', 'live'];

export const SESSION_LABELS: Record<StudySessionKind, string> = {
	level1: 'Definitions',
	level2: 'Multiple choice',
};

// Used for time estimates.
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

// A chapter's items for one element: its terms, or its practice questions.
export const elementItemIds = (chapter: IStudyChapter, element: MarkElement): string[] =>
	element === 'terms' ? chapter.termIds : chapter.questionIds;


////////////////////////////////////////////////////////////////////////
//  Choosing level items
////////////////////////////////////////////////////////////////////////

export interface ILevelSelection {
	// Item ids to ask, in order: every one the current pass still needs.
	ids: string[];
	// Items in the level.
	total: number;
	// The level was already finished (green, light green or red): going
	// through it again counts as finishing it again.
	practiceAll: boolean;
}

/*
	A level session asks, in one go, every item of the element not yet
	answered correctly in the current pass (all of them when no pass is
	running). `lastCorrectAt` maps item ids to their latest correct level
	answer (stored datetime).
*/
export const selectLevelItems = (
	chapter: IStudyChapter,
	kind: StudySessionKind,
	mark: IMarkState | undefined,
	lastCorrectAt: Map<string, string>,
	today: string,
	random: () => number = Math.random,
): ILevelSelection => {
	const all = elementItemIds(chapter, elementOfLevel(kind));
	const pass = activePassStart(mark?.passStartedAt ?? null, today);
	const done = new Set(passDoneItems(all, lastCorrectAt, pass));
	const ids = shuffled(all.filter((id) => !done.has(id)), random);
	return { ids, total: all.length, practiceAll: isFinished(markOf(mark?.completedAt ?? null, today)) };
};


////////////////////////////////////////////////////////////////////////
//  Asking an item
////////////////////////////////////////////////////////////////////////

// 'term': the definition is shown and the student picks the term. Study
// sessions always ask terms this way.
// 'definition': the term is shown and the student picks its definition. Only
// live class quizzes ask this way; checkAnswer still accepts it.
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
	answers. A term shows its definition and offers four terms: the right one
	and TERM_DISTRACTORS others from the same chapter, topped up from the rest
	of the course when the chapter has too few terms.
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

	const way: TermDirection = direction ?? 'term';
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

export interface IElementSummary {
	element: MarkElement;
	// Items in the element; 0 when the chapter has no content for it.
	total: number;
	mark: Mark;
	// Answered correctly in the level pass in progress; all of them for a
	// finished element with no pass running.
	done: number;
	// Eastern day it was last finished, "2026-11-20"; null if never.
	completedDay: string | null;
	// When the mark changes next by itself, and to what.
	nextChange: { day: string; mark: Mark } | null;
	// All-time: items answered at all, and right on the very first try.
	answered: number;
	firstTryCorrect: number;
}

export interface IChapterSummary {
	slug: string;
	folder: string;
	title: string;
	module: string;
	definitions: IElementSummary;
	questions: IElementSummary;
	readingMinutes: number;
}

export interface IReviewOption {
	folder: string;
	title: string;
	module: string;
	slug: string;
	element: MarkElement;
	mark: ReviewMark;
	completedDay: string;
	// Items the review would ask, and how many of those were missed last time.
	items: number;
	missed: number;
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
	// Share of the exam's chapter elements that are green or light green, 0..1; null with none.
	ready: number | null;
	elements: number;
}

export interface INextStep {
	kind: StudySessionKind | 'review';
	chapter?: string;
	chapterTitle?: string;
	label: string;
}

export interface IDashboard {
	course: string;
	title: string;
	today: string;
	chapters: IChapterSummary[];
	// Elements that are light green or red.
	reviewCount: number;
	nextStep: INextStep | null;
	weakSpots: IWeakSpot[];
	examReadiness: IExamReadiness[];
}

export interface IMarksInput {
	index: ICourseIndex;
	today: string;
	// Stored marks by elementKey(folder, element).
	marks: Map<string, IMarkState>;
	// Latest correct level answer per item (stored datetime).
	lastCorrectAt: Map<string, string>;
}

export interface IDashboardInput extends IMarksInput {
	states: Map<string, IItemState>;
	readingSecondsByFolder?: Map<string, number>;
}

export const summarizeElement = (
	chapter: IStudyChapter, element: MarkElement, input: IMarksInput, states: Map<string, IItemState> = new Map(),
): IElementSummary => {
	const ids = elementItemIds(chapter, element);
	const stored = input.marks.get(elementKey(chapter.folder, element));
	const completedAt = ids.length > 0 ? stored?.completedAt ?? null : null;
	const mark = markOf(completedAt, input.today);
	const pass = activePassStart(stored?.passStartedAt ?? null, input.today);
	const done = pass
		? passDoneItems(ids, input.lastCorrectAt, pass).length
		: isFinished(mark) ? ids.length : 0;

	let answered = 0;
	let firstTryCorrect = 0;
	for (const id of ids) {
		const state = states.get(id);
		if (!state) continue;
		answered += 1;
		if (state.first_correct) firstTryCorrect += 1;
	}

	return {
		element,
		total: ids.length,
		mark,
		done,
		completedDay: completedAt ? storedDay(completedAt) : null,
		nextChange: nextMarkChange(completedAt, input.today),
		answered,
		firstTryCorrect,
	};
};

/*
	Every element that is light green or red, in hub order, with how many
	items its review would ask. `missed` holds the items missed on their most
	recent first try (missedLastTime).
*/
export const reviewOptions = (input: IMarksInput, missed: Set<string>): IReviewOption[] => {
	const options: IReviewOption[] = [];
	for (const chapter of input.index.chapters) {
		for (const element of ['terms', 'questions'] as MarkElement[]) {
			const ids = elementItemIds(chapter, element);
			if (ids.length === 0) continue;
			const completedAt = input.marks.get(elementKey(chapter.folder, element))?.completedAt ?? null;
			const mark = markOf(completedAt, input.today);
			if (!needsReview(mark) || !completedAt) continue;
			const size = reviewSize(ids, mark, missed);
			options.push({
				folder: chapter.folder, title: chapter.title, module: chapter.module, slug: chapter.slug,
				element, mark, completedDay: storedDay(completedAt), items: size.total, missed: size.missed,
			});
		}
	}
	return options;
};

export const summarizeDashboard = (input: IDashboardInput): IDashboard => {
	const { index, states, today } = input;
	const reading = input.readingSecondsByFolder ?? new Map<string, number>();

	const chapters: IChapterSummary[] = index.chapters.map((c) => ({
		slug: c.slug,
		folder: c.folder,
		title: c.title,
		module: c.module,
		definitions: summarizeElement(c, 'terms', input, states),
		questions: summarizeElement(c, 'questions', input, states),
		readingMinutes: Math.round((reading.get(c.folder) ?? 0) / 60),
	}));

	const reviewCount = chapters.reduce((n, c) =>
		n + (needsReview(c.definitions.mark) && c.definitions.total > 0 ? 1 : 0) + (needsReview(c.questions.mark) && c.questions.total > 0 ? 1 : 0), 0);

	// Next step: a review if anything needs one, else the first level, in hub order, not finished.
	let nextStep: INextStep | null = reviewCount > 0 ? { kind: 'review', label: 'Review' } : null;
	for (const c of chapters) {
		if (nextStep) break;
		if (c.definitions.total > 0 && !isFinished(c.definitions.mark)) {
			nextStep = { kind: 'level1', chapter: c.folder, chapterTitle: c.title, label: `${c.title}: definitions` };
		} else if (c.questions.total > 0 && !isFinished(c.questions.mark)) {
			nextStep = { kind: 'level2', chapter: c.folder, chapterTitle: c.title, label: `${c.title}: multiple choice` };
		}
	}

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
		const elements = chapters
			.filter((c) => exam.folders.includes(c.folder))
			.flatMap((c) => [c.definitions, c.questions])
			.filter((e) => e.total > 0);
		const ready = elements.filter((e) => e.mark === 'green' || e.mark === 'light').length;
		return { slug: exam.slug, title: exam.title, ready: elements.length > 0 ? ready / elements.length : null, elements: elements.length };
	});

	return { course: index.course, title: index.title, today, chapters, reviewCount, nextStep, weakSpots, examReadiness };
};
