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

// Dot colors for each mark. 'expired' is black like 'none': finished once, now to redo.
export const MARK_COLORS: Record<Mark, string> = {
	none: '#212529',
	expired: '#212529',
	green: '#198754',
	light: '#8fd19e',
	red: '#dc3545',
};

// Short names, for the legend and screen readers.
export const MARK_NAMES: Record<Mark, string> = {
	none: 'Not done',
	green: 'Green',
	light: 'Light green',
	red: 'Red',
	expired: 'Redo',
};

/*
	What a chapter element's cell says, in words, so color is never the only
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
			return { text: 'Review', detail: `Done ${done}${next ? ` · red on ${next}` : ''}` };
		case 'red':
			return { text: 'Review overdue', detail: `Done ${done}${next ? ` · black on ${next}` : ''}` };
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
