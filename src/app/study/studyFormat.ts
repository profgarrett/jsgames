/*
	Small pure helpers shared by the study screens (dashboard, session,
	instructor and admin views). Kept free of React so they are unit tested.
*/
import { IElementSummary, StudySessionKind } from '../../shared/studyPlan';
import { Mark } from '../../shared/studyMarks';

// 0.62 -> "62%"; null -> "—"
export const formatShare = (share: number | null | undefined): string =>
	share === null || share === undefined || !Number.isFinite(share) ? '—' : `${Math.round(share * 100)}%`;

// 7 of 10 -> "70%"; nothing answered -> "—"
export const formatRatio = (right: number, total: number): string =>
	total > 0 ? formatShare(right / total) : '—';

// "2026-11-16" -> "Nov 16"; anything else comes back unchanged.
export const formatShortDate = (day: string | null | undefined): string => {
	const [y, m, d] = (day ?? '').split('-').map(Number);
	if (!y || !m || !d) return day ?? '';
	return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
};

// Icon colors for each mark (the shapes are in MarkIcon.tsx). Color only
// backs up the shape: green done, amber review, red overdue, gray to do.
export const MARK_COLORS: Record<Mark, string> = {
	none: '#adb5bd',
	expired: '#6c757d',
	green: '#198754',
	light: '#d97706',
	red: '#dc3545',
};

// Short names, for icon titles and screen readers. Never color names.
export const MARK_NAMES: Record<Mark, string> = {
	none: 'Not done',
	green: 'Done',
	light: 'Review',
	red: 'Review overdue',
	expired: 'Redo',
};

// A not-done level with some of it answered (dashboard only).
export const STARTED_NAME = 'Started';
export const STARTED_COLOR = '#6c757d';

/*
	What a chapter element's cell says, in words, so the icon is never the only
	signal: "Not done", "12 of 20", "Done Nov 20", "Review", "Review overdue",
	"Redo". `detail` is a second, quieter line.
*/
export const elementStatus = (e: IElementSummary): { text: string; detail: string } => {
	const done = formatShortDate(e.completedDay);
	const next = e.nextChange ? formatShortDate(e.nextChange.day) : '';
	const progress = e.done > 0 ? `${e.done} of ${e.total}` : '';
	switch (e.mark) {
		case 'green':
			return { text: `Done ${done}`, detail: next ? `Review from ${next}` : '' };
		case 'light':
			return { text: 'Review', detail: `Done ${done}${next ? ` · overdue ${next}` : ''}` };
		case 'red':
			return { text: 'Review overdue', detail: `Done ${done}${next ? ` · redo from ${next}` : ''}` };
		case 'expired':
			return { text: progress ? `Redo: ${progress}` : 'Redo', detail: `Last done ${done}` };
		default:
			return { text: progress || 'Not done', detail: '' };
	}
};

// "85% first try", or '' before anything is answered.
export const levelFirstTryText = (e: { answered: number; firstTryCorrect: number }): string =>
	e.answered > 0 ? `${formatRatio(e.firstTryCorrect, e.answered)} first try` : '';

export const sessionUrl = (course: string, kind: StudySessionKind, chapter: string): string => {
	const params = new URLSearchParams({ course, kind, chapter });
	return `/study/session?${params.toString()}`;
};

export const reviewUrl = (course: string): string => `/study/review?${new URLSearchParams({ course }).toString()}`;

// Link to a chapter page: "course_ais/ais09-fraud-techniques/index" -> "/pages/course_ais/ais09-fraud-techniques/index"
export const chapterUrl = (chapterSlug: string): string => `/pages/${chapterSlug}`;

/*
	Course and lesson folder of a chapter page, or null for any other page:
	"course_ais/ais09-fraud-techniques/index" -> { course, folder }.
*/
export const chapterFromSlug = (slug: string): { course: string; folder: string } | null => {
	const parts = (slug ?? '').replace(/^\/?(pages\/)?/, '').split('/').filter(Boolean);
	if (parts.length === 2 && parts[1] !== 'index') parts.push('index');
	if (parts.length !== 3 || parts[2] !== 'index' || !parts[0].startsWith('course_')) return null;
	if (parts[1] === 'exams') return null;
	return { course: parts[0], folder: parts[1] };
};

// Remembers the dashboard's course choice in this browser. Never throws.
const COURSE_KEY = 'study_course';
export const loadStoredCourse = (): string => {
	try {
		return window.localStorage.getItem(COURSE_KEY) ?? '';
	} catch {
		return '';
	}
};
export const storeCourse = (course: string): void => {
	try {
		window.localStorage.setItem(COURSE_KEY, course);
	} catch {
		// Private mode or storage disabled: the default course is fine.
	}
};
