import React, { CSSProperties, ReactElement, ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';

import { IBookHub, currentWeekDate, sameSlug } from './PageBookHub';
import { studyDay } from '../../shared/studySchedule';
import './book_home.css';

interface IPageBookContentsProps {
	hub: IBookHub;
	currentSlug: string;
	// Index into hub.sections of the module holding the current page, or -1
	// when the page is not listed (e.g. the hub page itself).
	currentSectionIndex: number;
	// A small status icon for each chapter (PageView.tsx: the student's mark,
	// or an empty ring for visitors). Optional; null leaves the space empty.
	statusFor?: (chapterSlug: string) => ReactNode;
}

/*
	Left-hand panel of the book layout: every chapter in the course, grouped
	by module (the hub's "## " headings) and, inside each module, by week
	(its "### Week ..." headings, shown without their dates), read from the
	course hub page (see PageBookHub.ts). Weeks never fold; this week (by
	the heading dates) sits on a white panel. Status icons are for chapters
	only. Within a module the chapter codes share one column, as wide as the
	module's longest code, so every title starts at the same place.

	Only the current chapter's module starts expanded; the others can be
	opened with their heading buttons. On a phone the whole panel folds
	behind a "Contents" button (see book_theme.css). PageView.tsx keys this
	component on the page slug, so both reset when the reader moves on.
*/
export default function PageBookContents({ hub, currentSlug, currentSectionIndex, statusFor }: IPageBookContentsProps): ReactElement {
	const [open, setOpen] = useState(false);
	const [expanded, setExpanded] = useState<Record<number, boolean>>({});

	const defaultIndex = currentSectionIndex >= 0 ? currentSectionIndex : 0;
	const thisWeek = currentWeekDate(hub, studyDay());
	const isExpanded = (index: number): boolean => expanded[index] ?? index === defaultIndex;

	return (
		<nav className={`book-contents${open ? ' is-open' : ''}`} aria-label='Book contents'>
			<button
				type='button'
				className='book-panel-toggle'
				aria-expanded={open}
				onClick={() => setOpen((current) => !current)}
			>
				Contents
			</button>

			<div className='book-contents-body'>
				<Link to={`/pages/${hub.rootSlug}`} className='book-contents-label'>Book home</Link>

				{hub.sections.map((section, index) => {
					const sectionOpen = isExpanded(index);
					const listId = `book-contents-section-${index}`;
					const codeChars = Math.max(0, ...section.chapters.map((chapter) => (chapter.code ?? '').length));
					const codeColumn = { '--book-code-chars': codeChars } as CSSProperties;

					return (
						<div key={index} className='book-contents-section'>
							<button
								type='button'
								className='book-contents-module'
								aria-expanded={sectionOpen}
								aria-controls={listId}
								onClick={() => setExpanded((prev) => ({ ...prev, [index]: !sectionOpen }))}
							>
								{section.kicker ? <span className='book-contents-kicker'>{section.kicker}</span> : null}
								<span className='book-contents-name'>{section.name || 'Chapters'}</span>
							</button>

							{sectionOpen ? (
								<div id={listId} className='book-contents-weeks' style={codeColumn}>
									{section.weeks.filter((week) => week.chapters.length > 0).map((week, weekIndex) => {
										const isCurrent = week.date !== null && week.date === thisWeek;
										const labelId = `${listId}-week-${weekIndex}`;

										return (
											<div key={weekIndex} className={`book-contents-week${isCurrent ? ' is-current' : ''}`}>
												{week.label ? (
													<div id={labelId} className='book-contents-week-label'>
														{week.label}
														{isCurrent ? <span className='visually-hidden'> (this week)</span> : null}
													</div>
												) : null}
												<ul className='book-contents-list' aria-labelledby={week.label ? labelId : undefined}>
													{week.chapters.map((chapter) => {
														const isCurrentPage = sameSlug(chapter.slug, currentSlug);

														return (
															<li key={chapter.slug}>
																<Link
																	to={`/pages/${chapter.slug}`}
																	className={`book-contents-link${isCurrentPage ? ' is-current' : ''}`}
																	aria-current={isCurrentPage ? 'page' : undefined}
																>
																	{statusFor ? <span className='book-contents-status'>{statusFor(chapter.slug)}</span> : null}
																	<span className='book-contents-code'>{chapter.code ?? ''}</span>
																	<span className='book-contents-text'>{chapter.title}</span>
																</Link>
															</li>
														);
													})}
												</ul>
											</div>
										);
									})}
								</div>
							) : null}
						</div>
					);
				})}
			</div>
		</nav>
	);
}
