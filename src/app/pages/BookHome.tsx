import React, { ReactElement, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';

import iPage from './iPage';
import BookCover from './BookCover';
import PagePractice from './PagePractice';
import { IBookChapter, parseBookHub, extractTitle, currentWeekDate, weekNumber } from './PageBookHub';
import { prepareMarkdownForSlug } from './PagePrepareMarkdown';
import { extractQuizQuestions, removeQuizSection } from './PageQuiz';
import { IModuleLink } from './PageModuleLinks';
import { bookForCourse } from './bookCatalog';
import {
	combinedStatus, dueChapterCodes, dueSummary, extractHubIntro, formatReadingTime, loginUrl,
} from './bookStatus';
import { useStudyDashboard, isSignedIn } from './useStudyData';
import { ChapterStatusIcon, LockIcon, SignInIcon } from './StatusBits';
import { chapterFromSlug, formatShortDate, reviewUrl } from '../study/studyFormat';
import { studyDay } from '../../shared/studySchedule';
import { tutorialsForChapter } from '../../shared/chapterTutorials';
import { IChapterSummary } from '../../shared/studyPlan';
import './book_theme.css';
import './book_home.css';

/*
	A book's front page: what /pages/course_xxx/index shows (see
	PageViewContainer.tsx). Built from the course hub page -- its title,
	byline and description, and its "## Module" and "### Week" headings and
	chapter links (parseBookHub in PageBookHub.ts).

	  - Each module lists its chapters by week. A gutter on the left names the
	    week and its start date; this week (by the heading dates) sits on a
	    white panel. Italic lines under a week heading (holidays, breaks) show
	    above its chapters.

	  - Everyone sees the cover, the description and the contents. Every
	    chapter opens and reads without an account.
	  - Signed-in students see, for each chapter, the time they have spent
	    reading it and one status for its Definitions and Problems together
	    (the worse of the two; combinedStatus in bookStatus.ts), which links
	    to the chapter. A large Review button pulls in everything due across
	    the book, and a smaller Flashcards button lets them pick chapters.
	  - Visitors see "? Sign in to track" in place of reading time and
	    status, and the Review and Flashcards buttons lead to the login page.

	The hub's full schedule as written (extra readings, further resources)
	folds away at the foot of the page.
*/

interface IBookHomeProps {
	page: iPage;
}

export default function BookHome({ page }: IBookHomeProps): ReactElement {
	const course = page.slug.split('/')[0];
	const book = bookForCourse(course);
	const hub = useMemo(() => parseBookHub(page.markdown, page.slug, course), [page.markdown, page.slug, course]);
	const intro = useMemo(() => extractHubIntro(page.markdown), [page.markdown]);
	const title = book?.title || hub.title || page.title;
	const signedIn = isSignedIn();
	const dashboard = useStudyDashboard(course);
	const [mode, setMode] = useState<'book' | 'flashcards'>('book');
	const here = `/pages/${page.slug}`;

	useEffect(() => {
		document.body.classList.add('book-theme-body');
		return () => document.body.classList.remove('book-theme-body');
	}, []);

	useEffect(() => {
		window.scrollTo(0, 0);
	}, [mode]);

	const byFolder = useMemo(() => {
		const map = new Map<string, IChapterSummary>();
		for (const chapter of dashboard?.chapters ?? []) map.set(chapter.folder, chapter);
		return map;
	}, [dashboard]);

	// Chapters with key terms, for the flashcard picker -- labelled as in the contents.
	const flashcardChapters = useMemo((): IModuleLink[] | null => {
		if (!dashboard) return null;
		const list: IModuleLink[] = [];
		for (const section of hub.sections) {
			for (const chapter of section.chapters) {
				const folder = chapterFromSlug(chapter.slug)?.folder ?? '';
				const summary = byFolder.get(folder);
				if (summary && summary.definitions.total > 0) {
					list.push({ slug: chapter.slug, title: `${chapter.code ? `${chapter.code} · ` : ''}${chapter.title} (${summary.definitions.total} terms)` });
				}
			}
		}
		return list;
	}, [dashboard, hub, byFolder]);

	const schedule = useMemo(() => {
		const body = extractTitle(prepareMarkdownForSlug(page.markdown, page.slug)).body;
		return extractQuizQuestions(body).length > 0 ? removeQuizSection(body) : body;
	}, [page.markdown, page.slug]);

	if (mode === 'flashcards') {
		return (
			<div className='bookhome'>
				<main className='book-main markdown-page bookhome-practice'>
					<PagePractice
						page={page}
						flashcardsOnly
						modules={flashcardChapters}
						onExit={() => setMode('book')}
						exitLabel='Back to the book'
					/>
				</main>
			</div>
		);
	}

	const dueCodes = dashboard ? dueChapterCodes(dashboard.chapters) : [];

	let reviewAction: ReactElement | null = null;
	if (!signedIn) {
		reviewAction = (
			<a className='bookhome-review' href={loginUrl(here)}>
				<span className='bookhome-review-title'>Sign in to review</span>
				<span className='bookhome-review-sub'>Track definitions and problems, and get reminded when to review</span>
			</a>
		);
	} else if (dashboard && dashboard.reviewCount > 0) {
		reviewAction = (
			<Link className='bookhome-review' to={reviewUrl(course)}>
				<span className='bookhome-review-title'>
					Review now <span className='bookhome-review-badge'>{ dashboard.reviewCount } due</span>
				</span>
				<span className='bookhome-review-sub'>{ dueSummary(dueCodes) }</span>
			</Link>
		);
	} else if (dashboard) {
		reviewAction = (
			<div className='bookhome-review is-quiet'>
				<span className='bookhome-review-title'>Nothing to review yet</span>
				<span className='bookhome-review-sub'>
					Finish a chapter&apos;s definitions or problems and it comes back here for review a week later.
				</span>
			</div>
		);
	}

	const flashcardsAction = signedIn ? (
		<button type='button' className='bookhome-flash' onClick={() => setMode('flashcards')}>
			Flashcards · pick chapters
		</button>
	) : (
		<a className='bookhome-flash' href={loginUrl(here)} title='Sign in to use flashcards'>
			<LockIcon />Flashcards
		</a>
	);

	const thisWeek = currentWeekDate(hub, studyDay());

	const renderChapter = (chapter: IBookChapter): ReactElement => {
		const folder = chapterFromSlug(chapter.slug)?.folder ?? '';
		const summary = byFolder.get(folder);
		const status = combinedStatus(summary);
		const tutorials = tutorialsForChapter(course, folder).length;
		const tags = [
			summary && summary.definitions.total > 0 ? `${summary.definitions.total} terms` : '',
			summary && summary.questions.total > 0 ? `${summary.questions.total} problems` : '',
			tutorials > 0 ? `${tutorials} Excel tutorial${tutorials === 1 ? '' : 's'}` : '',
		].filter(Boolean).join(' · ');
		const to = `/pages/${chapter.slug}`;

		return (
			<li key={chapter.slug} className='bookhome-row'>
				<span className='bookhome-code'>{ chapter.code ?? '' }</span>
				<span className='bookhome-chapter'>
					<Link to={to}>{ chapter.title }</Link>
					{ tags ? <span className='bookhome-tags'>{ tags }</span> : null }
				</span>
				{ signedIn ? (
					<>
						<span className='bookhome-reading' title='Time you have spent reading this chapter'>
							{ summary ? formatReadingTime(summary.readingMinutes) : '' }
						</span>
						<span className='bookhome-status'>
							{ !summary ? null : status.hasContent ? (
								<Link to={to} aria-label={`${chapter.title}: ${status.label}`}>
									<ChapterStatusIcon status={status} />{ status.label }
								</Link>
							) : (
								<span className='bookhome-none' title='No definitions or problems in this chapter'>&ndash;</span>
							) }
						</span>
					</>
				) : (
					<span className='bookhome-status'>
						<a className='is-signin' href={loginUrl(here)} aria-label={`Sign in to track ${chapter.title}`}>
							<SignInIcon />Sign in to track
						</a>
					</span>
				) }
			</li>
		);
	};

	return (
		<div className='bookhome'>
			<section className='bookhome-band'>
				<div className='bookhome-band-inner'>
					<nav className='bookhome-crumb' aria-label='Breadcrumb'>
						<Link to='/'>Library</Link> &rsaquo; { title }
					</nav>
					<div className='bookhome-head'>
						{ book ? <BookCover book={book} small /> : null }
						<div className='bookhome-text'>
							<h1 className='bookhome-title'>{ title }</h1>
							{ intro.byline.length > 0 ? <div className='bookhome-byline'>{ intro.byline.join(' · ') }</div> : null }
							<div className='bookhome-about'>
								{ intro.paragraphs.map((paragraph, i) => (
									<ReactMarkdown key={i} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{ paragraph }</ReactMarkdown>
								)) }
							</div>
							<div className='bookhome-actions'>
								{ reviewAction }
								{ flashcardsAction }
								{ signedIn ? (
									<Link className='bookhome-dashboard-link' to={`/study/me?${new URLSearchParams({ course }).toString()}`}>
										Weak spots and exam readiness
									</Link>
								) : null }
							</div>
						</div>
					</div>
				</div>
			</section>

			<div className='bookhome-body'>

				{ hub.sections.map((section, sectionIndex) => (
					<section key={sectionIndex} className='bookhome-module'>
						{ section.kicker ? <div className='bookhome-module-kicker'>{ section.kicker }</div> : null }
						<h3>{ section.name || 'Chapters' }</h3>
						{ section.weeks.map((week, weekIndex) => {
							const number = weekNumber(week.label);
							const isCurrent = week.date !== null && week.date === thisWeek;
							const isUpcoming = week.date !== null && thisWeek !== null && week.date > thisWeek;

							return (
								<div
									key={weekIndex}
									className={`bookhome-week${isCurrent ? ' is-current' : ''}${isUpcoming ? ' is-upcoming' : ''}`}
								>
									<div className='bookhome-week-gutter'>
										{ week.label ? (
											<h4 className='bookhome-week-label'>
												{ number ? (
													<><span className='bookhome-week-kicker'>Week</span> <span className='bookhome-week-number'>{ number }</span></>
												) : week.label }
												{ isCurrent ? <span className='visually-hidden'> (this week)</span> : null }
											</h4>
										) : null }
										{ week.date ? <div className='bookhome-week-date'>{ formatShortDate(week.date) }</div> : null }
									</div>
									<div className='bookhome-week-body'>
										{ week.notes.map((note, i) => <p key={i} className='bookhome-week-note'>{ note }</p>) }
										{ week.chapters.length > 0 ? (
											<ul className={`bookhome-list${signedIn ? '' : ' is-visitor'}`}>
												{ week.chapters.map(renderChapter) }
											</ul>
										) : null }
									</div>
								</div>
							);
						}) }
					</section>
				)) }

				<details className='bookhome-schedule'>
					<summary>Course schedule, assignments and extra readings</summary>
					<div className='book-main markdown-page'>
						<div className='book-body'>
							<ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{ schedule }</ReactMarkdown>
						</div>
					</div>
				</details>
			</div>
		</div>
	);
}
