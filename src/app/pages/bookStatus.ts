/*
	Pure helpers behind the book pages (BookHome.tsx, the chapter study bar
	and the contents panel). Kept free of React so they are unit tested in
	test/bookStatus.test.cjs.

	A chapter's two study elements, Definitions and Problems (multiple
	choice), each carry a mark (src/shared/studyMarks.ts). The book page shows
	one status per chapter, the worse of the two:

		review overdue  >  review  >  redo  >  not done / started  >  done

	A chapter where one element is done and the other is not reads "Started".
*/
import { IChapterSummary, IElementSummary } from '../../shared/studyPlan';
import { Mark } from '../../shared/studyMarks';
import { IfLevels, PASSING_GRADE } from '../../shared/IfLevelSchema';
import { MARK_NAMES, STARTED_NAME } from '../study/studyFormat';
import { getChapterCode } from './PageBookHub';

export interface IChapterStatus {
	// False when the chapter has no key terms and no problems: reading only.
	hasContent: boolean;
	mark: Mark;
	// Only for mark 'none': some of the chapter has been answered or finished.
	started: boolean;
	// "Done", "Review", "Review overdue", "Redo", "Started", "Not done"; '' without content.
	label: string;
}

type ElementPair = Pick<IChapterSummary, 'definitions' | 'questions'>;

// Marks that outrank everything else, worst first.
const URGENT: Mark[] = ['red', 'light', 'expired'];

export const combinedStatus = (chapter: ElementPair | null | undefined): IChapterStatus => {
	const elements: IElementSummary[] = chapter
		? [chapter.definitions, chapter.questions].filter((e) => e && e.total > 0)
		: [];
	if (elements.length === 0) return { hasContent: false, mark: 'none', started: false, label: '' };

	for (const mark of URGENT) {
		if (elements.some((e) => e.mark === mark)) return { hasContent: true, mark, started: false, label: MARK_NAMES[mark] };
	}
	if (elements.every((e) => e.mark === 'green')) return { hasContent: true, mark: 'green', started: false, label: MARK_NAMES.green };

	const started = elements.some((e) => e.mark === 'green' || e.done > 0);
	return { hasContent: true, mark: 'none', started, label: started ? STARTED_NAME : MARK_NAMES.none };
};

// Minutes a student has spent reading: 0 -> "—", 12 -> "12 min", 75 -> "1 h 15 min".
export const formatReadingTime = (minutes: number | null | undefined): string => {
	const m = Math.round(Number(minutes) || 0);
	if (m <= 0) return '—';
	if (m < 60) return `${m} min`;
	const hours = Math.floor(m / 60);
	const rest = m % 60;
	return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
};

// Short codes ("ais08") of the chapters with something due for review, in book order.
export const dueChapterCodes = (chapters: IChapterSummary[]): string[] =>
	chapters
		.filter((c) => [c.definitions, c.questions].some((e) => e && e.total > 0 && (e.mark === 'light' || e.mark === 'red')))
		.map((c) => getChapterCode(c.slug)?.code ?? c.folder);

// "From ais08", "From ais08 and ais10", "From ais08, ais10 and ais23"; past four, "From 6 chapters".
export const dueSummary = (codes: string[]): string => {
	if (codes.length === 0) return '';
	if (codes.length > 4) return `From ${codes.length} chapters`;
	if (codes.length === 1) return `From ${codes[0]}`;
	return `From ${codes.slice(0, -1).join(', ')} and ${codes[codes.length - 1]}`;
};

// The login page, sending the student back to `target` afterwards (see LoginContainer).
export const loginUrl = (target: string): string =>
	!target || target === '/' ? '/login/' : `/login/?url=${encodeURIComponent(target)}`;

/*
	The part of a course hub page above its first "## " heading, split into
	the byline (lines that are wholly bold or italic: author, department,
	university) and the paragraphs that describe the course. HTML comments
	are dropped first -- course_dv keeps private notes, headings and all,
	inside one.
*/
export const extractHubIntro = (markdown: string): { byline: string[]; paragraphs: string[] } => {
	const byline: string[] = [];
	const paragraphs: string[] = [];
	let current: string[] = [];
	let seenTitle = false;

	const flush = (): void => {
		if (current.length > 0) paragraphs.push(current.join(' '));
		current = [];
	};

	for (const raw of (markdown ?? '').replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
		const line = raw.trim();
		if (/^#\s/.test(line)) {
			if (seenTitle) break;
			seenTitle = true;
			continue;
		}
		if (/^#{2,6}\s/.test(line)) break;
		if (!seenTitle) continue;

		if (line === '') {
			flush();
		} else if (/^(\*\*[^*].*\*\*|\*[^*].*\*|_[^_].*_)$/.test(line)) {
			flush();
			byline.push(line.replace(/^(\*\*|\*|_)|(\*\*|\*|_)$/g, '').trim());
		} else {
			current.push(line);
		}
	}
	flush();

	return { byline, paragraphs };
};


/*
	The exam review pages a course hub links to, in the order first linked,
	e.g. "[Exam 2 Review](exams/exam2)" -> { slug: 'course_ais/exams/exam2',
	title: 'Exam 2 Review' }. Relative ("exams/exam2", "./exams/exam2") and
	absolute ("/pages/course_ais/exams/exam2") links both count; a trailing
	"/index" or ".md" is dropped. HTML comments are skipped.
*/
export const extractHubExams = (markdown: string, course: string): { slug: string; title: string }[] => {
	const exams: { slug: string; title: string }[] = [];
	const seen = new Set<string>();
	const text = (markdown ?? '').replace(/<!--[\s\S]*?-->/g, '');
	const LINK_RE = /\[([^\]]+)\]\(\s*(?:\/pages\/([\w-]+)\/|\.\/)?exams\/([\w-]+?)(?:\/index)?(?:\.md)?\s*\)/g;

	for (let match = LINK_RE.exec(text); match !== null; match = LINK_RE.exec(text)) {
		if (match[2] && match[2] !== course) continue;
		const slug = `${course}/exams/${match[3]}`;
		if (seen.has(slug)) continue;
		seen.add(slug);
		exams.push({ slug, title: match[1].trim() });
	}

	return exams;
};

// "Exam 2 Review" -> "Exam 2", for the compact exam links on a book's front page.
export const shortExamTitle = (title: string): string => (title ?? '').replace(/\s+review\s*$/i, '').trim() || title;

/*
	Tutorial progress for a chapter's Excel.fun tutorials.

	grades is one row of /api/reports/grades (highest score per level code,
	plus the username); uncompleted is /api/levels/levels/byCompleted/false.
	A tutorial is done once its best score reaches PASSING_GRADE.
*/
export type TutorialState = 'done' | 'started' | 'not';

export interface ITutorialProgress {
	code: string;
	title: string;
	description: string;
	grade: number | null;
	inProgressId: string | null;
	state: TutorialState;
	// Resume the attempt in progress, else the tutorial's attempt list (which starts one).
	href: string;
}

export const summarizeTutorials = (
	codes: string[],
	grades: Record<string, unknown>,
	uncompleted: { code: string; _id: string }[],
): ITutorialProgress[] => codes.map((code) => {
	const level = IfLevels.find((l) => l.code === code);
	const value = grades ? grades[code] : undefined;
	const grade = typeof value === 'number' ? value : null;
	const open = (uncompleted ?? []).find((l) => l.code === code);
	const inProgressId = open ? String(open._id) : null;
	const state: TutorialState = grade !== null && grade >= PASSING_GRADE
		? 'done'
		: inProgressId !== null || grade !== null ? 'started' : 'not';

	return {
		code,
		title: level?.title ?? code,
		description: level?.description ?? '',
		grade,
		inProgressId,
		state,
		href: inProgressId !== null ? `/ifgame/level/${inProgressId}/play` : `/ifgame/levels/${code}/`,
	};
});

// "3 of 7 done", or "" before any are loaded.
export const tutorialsDoneText = (tutorials: ITutorialProgress[] | null): string =>
	tutorials && tutorials.length > 0
		? `${tutorials.filter((t) => t.state === 'done').length} of ${tutorials.length} done`
		: '';
