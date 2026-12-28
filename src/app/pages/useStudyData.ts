/*
	The signed-in student's study data for the book pages: their marks and
	reading time per chapter (GET /api/study/dashboard), and their
	tutorial progress (grades plus attempts in progress).

	Both hooks do nothing for visitors and fail silently: the book stays
	readable whatever happens to these requests, and the pages simply show
	no status until (or unless) the data arrives.
*/
import { useEffect, useState } from 'react';

import { IDashboard } from '../../shared/studyPlan';
import { getUserFromBrowser } from '../components/Authentication';
import { ITutorialProgress, summarizeTutorials } from './bookStatus';

const getJsonQuietly = async <T>(url: string): Promise<T> => {
	const response = await fetch(url, { credentials: 'include', headers: { 'Accept': 'application/json' } });
	if (!response.ok) throw new Error(`${response.status}`);
	const json = await response.json();
	if (json && typeof json === 'object' && 'error' in json) throw new Error(String(json.error));
	return json as T;
};

export const isSignedIn = (): boolean => getUserFromBrowser().username !== '';

/*
	The student's dashboard for one course ("course_ais"), or null for
	visitors, while loading, and on any error. Fetched afresh each time the
	course changes or the component mounts, so marks earned in a level show
	up when the student comes back to the book.
*/
export function useStudyDashboard(course: string): IDashboard | null {
	const [loaded, setLoaded] = useState<{ course: string; dashboard: IDashboard } | null>(null);
	const enabled = course !== '' && isSignedIn();

	useEffect(() => {
		if (!enabled) return;
		let ignore = false;
		getJsonQuietly<IDashboard>(`/api/study/dashboard?${new URLSearchParams({ course }).toString()}`)
			.then((dashboard) => { if (!ignore) setLoaded({ course, dashboard }); })
			.catch(() => { /* No status shown; the page still works. */ });
		return () => { ignore = true; };
	}, [enabled, course]);

	return enabled && loaded && loaded.course === course ? loaded.dashboard : null;
}

/*
	Progress on the given tutorial codes, or null for visitors, while
	loading, on any error, and when there are no codes.
*/
export function useTutorialProgress(codes: string[]): ITutorialProgress[] | null {
	const key = codes.join(',');
	const [loaded, setLoaded] = useState<{ key: string; tutorials: ITutorialProgress[] } | null>(null);
	const enabled = key !== '' && isSignedIn();

	useEffect(() => {
		if (!enabled) return;
		let ignore = false;
		const username = getUserFromBrowser().username;
		Promise.all([
			getJsonQuietly<Record<string, unknown>[]>(`/api/reports/grades?username=${encodeURIComponent(username)}`),
			getJsonQuietly<{ code: string; _id: string }[]>('/api/levels/levels/byCompleted/false'),
		])
			.then(([grades, uncompleted]) => {
				if (ignore) return;
				const row = Array.isArray(grades) && grades.length > 0 ? grades[0] : {};
				setLoaded({ key, tutorials: summarizeTutorials(key.split(','), row, Array.isArray(uncompleted) ? uncompleted : []) });
			})
			.catch(() => { /* No status shown; the tutorial links still work. */ });
		return () => { ignore = true; };
	}, [enabled, key]);

	return enabled && loaded && loaded.key === key ? loaded.tutorials : null;
}

/*
	The courses the signed-in user's sections link to (GET /api/study/courses),
	used to decide who may open a restricted book. Visitors get [] at once.
	null while loading. On an error, [] -- the user then sees the "contact
	your professor" message, which is the safe side for this check.
*/
let _linkedCache: string[] | null = null;

export function useLinkedCourses(): string[] | null {
	const signedIn = isSignedIn();
	const [linked, setLinked] = useState<string[] | null>(signedIn ? _linkedCache : []);

	useEffect(() => {
		if (!signedIn) { setLinked([]); return; }
		let ignore = false;
		getJsonQuietly<{ linked?: unknown }>('/api/study/courses')
			.then((json) => {
				const list = Array.isArray(json.linked) ? json.linked.filter((c): c is string => typeof c === 'string') : [];
				_linkedCache = list;
				if (!ignore) setLinked(list);
			})
			.catch(() => { if (!ignore) setLinked([]); });
		return () => { ignore = true; };
	}, [signedIn]);

	return linked;
}
