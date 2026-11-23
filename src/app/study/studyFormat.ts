/*
	Small pure helpers shared by the study screens (dashboard, session,
	instructor and admin views). Kept free of React so they are unit tested.
*/
import { ILevelSummary, StudySessionKind } from '../../shared/studyPlan';

// 0.62 -> "62%"; null -> "—"
export const formatShare = (share: number | null | undefined): string =>
	share === null || share === undefined || !Number.isFinite(share) ? '—' : `${Math.round(share * 100)}%`;

// 7 of 10 -> "70%"; nothing answered -> "—"
export const formatRatio = (right: number, total: number): string =>
	total > 0 ? formatShare(right / total) : '—';

/*
	A level's status as students read it: "Complete", "14 of 20", "Not
	started", or '' for a level the chapter has no content for.
*/
export const levelStatusText = (level: ILevelSummary): string => {
	if (level.status === 'none') return '';
	if (level.status === 'complete') return 'Complete';
	if (level.status === 'not_started') return 'Not started';
	return `${level.done} of ${level.total}`;
};

// "85% first try", or '' before anything is answered.
export const levelFirstTryText = (level: ILevelSummary): string =>
	level.answered > 0 ? `${formatRatio(level.firstTryCorrect, level.answered)} first try` : '';

export const sessionUrl = (course: string, kind: StudySessionKind, chapter?: string): string => {
	const params = new URLSearchParams({ course, kind });
	if (chapter) params.set('chapter', chapter);
	return `/study/session?${params.toString()}`;
};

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

// "2026-11-16" -> "Week of Nov 16"
export const formatReviewWeek = (week: string): string => {
	const [y, m, d] = (week ?? '').split('-').map(Number);
	if (!y || !m || !d) return week;
	const label = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
	return `Week of ${label}`;
};

export const REVIEW_SETTING_LABELS: Record<string, string> = {
	old_terms: 'Old term review',
	new_terms: 'New term refreshing',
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
