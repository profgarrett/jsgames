/*
	The study item index: every term and practice question in every course
	chapter, with a stable id, read straight from the markdown in static/pages.

	Content stays in markdown. This index is rebuilt from it on demand (cached
	for INDEX_TTL_MS), so an edited page is picked up without a restart, the
	same way app_pages.ts serves page edits live.

	Chapters, and their Module, come from each course hub
	(static/pages/<course>/index.md) via parseCourseHub. The study system
	does not use the hub's weeks: chapters are reviewed by how long ago they
	were finished (see src/shared/studyMarks.ts).
*/
import fs from 'fs';
import path from 'path';

import { PAGES_DIR } from './app_pages';
import {
	parseCourseHub,
	extractFlashcards,
	extractQuizQuestions,
	extractExamChapterFolders,
	termItemId,
} from './../shared/courseContent';
import { ICourseIndex, IStudyChapter, IStudyItem, IExamPage } from './../shared/studyPlan';

export const INDEX_TTL_MS = 60 * 1000;

// Item ids are stored in VARCHAR(255) columns.
const MAX_ID_LENGTH = 255;

export interface IStudyIndex {
	builtAt: number;
	courses: Map<string, ICourseIndex>;
	items: Map<string, IStudyItem>;
	// Content problems worth showing an admin (missing codes, repeated ids).
	problems: string[];
}

const readMarkdown = (pagesDir: string, slug: string): string | null => {
	const file = path.join(pagesDir, `${slug}.md`);
	try {
		return fs.readFileSync(file, 'utf8');
	} catch {
		return null;
	}
};

const firstHeading = (markdown: string): string => {
	const match = markdown.match(/^#\s+(.+?)\s*$/m);
	return match ? match[1].trim() : '';
};

// Course folders: static/pages/course_* that have a hub page.
export const listCourses = (pagesDir: string = PAGES_DIR): string[] => {
	try {
		return fs.readdirSync(pagesDir, { withFileTypes: true })
			.filter((d) => d.isDirectory() && d.name.startsWith('course_') && fs.existsSync(path.join(pagesDir, d.name, 'index.md')))
			.map((d) => d.name)
			.sort();
	} catch {
		return [];
	}
};

// Exam review pages under <course>/exams, with the lesson folders each pulls in.
const readExamPages = (pagesDir: string, course: string): IExamPage[] => {
	const dir = path.join(pagesDir, course, 'exams');
	let files: string[];
	try {
		files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
	} catch {
		return [];
	}
	const exams: IExamPage[] = [];
	for (const file of files) {
		const slug = `${course}/exams/${file.replace(/\.md$/, '')}`;
		const markdown = readMarkdown(pagesDir, slug) ?? '';
		const title = firstHeading(markdown) || file.replace(/\.md$/, '');
		const folders = extractExamChapterFolders(markdown, course);
		if (folders.length > 0) exams.push({ slug, title, folders });
	}
	return exams;
};

/*
	Build the index for one course. `seen` carries ids across courses so a
	repeated id is reported once and the first one wins.
*/
export const buildCourseIndex = (
	course: string,
	pagesDir: string = PAGES_DIR,
	seen: Map<string, string> = new Map(),
	problems: string[] = [],
): ICourseIndex => {
	const hub = parseCourseHub(readMarkdown(pagesDir, `${course}/index`) ?? '', course);
	const items: Record<string, IStudyItem> = {};
	const chapters: IStudyChapter[] = [];

	const add = (item: IStudyItem): boolean => {
		const where = seen.get(item.id);
		if (where) {
			problems.push(`${item.chapterSlug}: id ${item.id} is already used in ${where}`);
			return false;
		}
		seen.set(item.id, item.chapterSlug);
		items[item.id] = item;
		return true;
	};

	for (const chapter of hub.chapters) {
		const markdown = readMarkdown(pagesDir, chapter.slug);
		const termIds: string[] = [];
		const questionIds: string[] = [];

		if (markdown) {
			for (const card of extractFlashcards(markdown)) {
				const id = termItemId(chapter.folder, card.term).slice(0, MAX_ID_LENGTH);
				const ok = add({
					id, kind: 'term', course, folder: chapter.folder, chapterSlug: chapter.slug,
					term: card.term, definition: card.definition,
				});
				if (ok) termIds.push(id);
			}

			for (const q of extractQuizQuestions(markdown, chapter.slug)) {
				if (!q.code) {
					problems.push(`${chapter.slug}: question has no code: ${q.prompt.slice(0, 70)}`);
					continue;
				}
				const ok = add({
					id: q.code, kind: 'question', course, folder: chapter.folder, chapterSlug: chapter.slug,
					prompt: q.prompt, answers: q.answers,
				});
				if (ok) questionIds.push(q.code);
			}
		}

		chapters.push({ ...chapter, termIds, questionIds });
	}

	return {
		course,
		title: hub.title || course,
		chapters,
		items,
		exams: readExamPages(pagesDir, course),
	};
};

export const buildStudyIndex = (pagesDir: string = PAGES_DIR): IStudyIndex => {
	const courses = new Map<string, ICourseIndex>();
	const items = new Map<string, IStudyItem>();
	const seen = new Map<string, string>();
	const problems: string[] = [];

	for (const course of listCourses(pagesDir)) {
		const index = buildCourseIndex(course, pagesDir, seen, problems);
		courses.set(course, index);
		for (const item of Object.values(index.items)) items.set(item.id, item);
	}

	return { builtAt: Date.now(), courses, items, problems };
};

let cached: IStudyIndex | null = null;

// The current index, rebuilt when older than INDEX_TTL_MS.
export const getStudyIndex = (): IStudyIndex => {
	if (cached === null || Date.now() - cached.builtAt > INDEX_TTL_MS) cached = buildStudyIndex();
	return cached;
};

// Lesson folder for a page view path: "/pages/course_ais/ais09-fraud-techniques/index" -> "ais09-fraud-techniques".
export const folderFromPagePath = (pagePath: string, course: string): string | null => {
	const match = (pagePath ?? '').match(new RegExp(`^/?(?:pages/)?${course}/([^/]+)`));
	return match ? match[1] : null;
};
