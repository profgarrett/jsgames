import React, { ReactElement } from 'react';
import { Link } from 'react-router-dom';

import MarkIcon from '../study/MarkIcon';
import { elementStatus, sessionUrl } from '../study/studyFormat';
import { IElementSummary, StudySessionKind } from '../../shared/studyPlan';
import { ITutorialProgress, loginUrl, summarizeTutorials, tutorialsDoneText } from './bookStatus';
import { LockIcon } from './StatusBits';
import './book_home.css';

/*
	The study tools at the top of a chapter, under its title: Definitions and
	Problems (the chapter's two tracked levels, src/app/study/) and the
	chapter's Excel.fun tutorials, if it has any (src/shared/chapterTutorials.ts).
	Each shows the student's status. Flashcards are not here: they sit under
	the chapter's Key Terms list (PageView.tsx).

	All of them need an account. Visitors see the same buttons with an empty
	ring and "Sign in to start", and each leads to the login page, which
	sends them on to the tool afterwards.
*/

interface IChapterStudyBarProps {
	course: string;
	folder: string;
	// The chapter page, for the login page to come back to.
	pagePath: string;
	termCount: number;
	questionCount: number;
	tutorialCodes: string[];
	signedIn: boolean;
	// The student's marks for the two levels; undefined until loaded.
	definitions?: IElementSummary;
	questions?: IElementSummary;
	tutorials: ITutorialProgress[] | null;
	tutorialsOpen: boolean;
	onToggleTutorials: () => void;
}

const LevelStatus = ({ element }: { element?: IElementSummary }): ReactElement | null => {
	if (!element) return null;
	const status = elementStatus(element);
	return (
		<>
			<span className='study-item-status'><MarkIcon mark={element.mark} started={element.done > 0} />{ status.text }</span>
			{ status.detail ? <span className='study-item-detail'>{ status.detail }</span> : null }
		</>
	);
};

const SignedOutStatus = (): ReactElement => (
	<span className='study-item-status'><MarkIcon mark='none' />Sign in to start</span>
);

export default function ChapterStudyBar(props: IChapterStudyBarProps): ReactElement | null {
	const { course, folder, pagePath, termCount, questionCount, tutorialCodes, signedIn, tutorials, tutorialsOpen } = props;
	if (termCount === 0 && questionCount === 0 && tutorialCodes.length === 0) return null;

	const level = (kind: StudySessionKind, label: string, count: string, element?: IElementSummary): ReactElement => {
		const target = sessionUrl(course, kind, folder);
		return (
			<Link className='study-item' to={signedIn ? target : loginUrl(target)}>
				<span className='study-item-label'>{ signedIn ? null : <LockIcon /> }{ label }</span>
				<span className='study-item-count'>{ count }</span>
				{ signedIn ? <LevelStatus element={element} /> : <SignedOutStatus /> }
			</Link>
		);
	};

	const tutorialCount = `${tutorialCodes.length} Excel tutorial${tutorialCodes.length === 1 ? '' : 's'}`;
	const doneCount = tutorials ? tutorials.filter((t) => t.state === 'done').length : 0;
	const tutorialMark = !tutorials ? null : doneCount === tutorials.length ? 'green' : 'none';
	// Titles and links even before (or without) the student's progress.
	const tutorialList = tutorials ?? summarizeTutorials(tutorialCodes, {}, []);

	return (
		<>
			<div className='study-bar' role='group' aria-label='Study this chapter'>
				{ termCount > 0 ? level('level1', 'Definitions', `${termCount} terms`, props.definitions) : null }
				{ questionCount > 0 ? level('level2', 'Problems', `${questionCount} multiple-choice questions`, props.questions) : null }
				{ tutorialCodes.length === 0 ? null : signedIn ? (
					<button
						type='button'
						className={`study-item${tutorialsOpen ? ' is-open' : ''}`}
						aria-expanded={tutorialsOpen}
						aria-controls='chapter-tutorials'
						onClick={props.onToggleTutorials}
					>
						<span className='study-item-label'>Tutorials</span>
						<span className='study-item-count'>{ tutorialCount }</span>
						{ tutorialMark ? (
							<span className='study-item-status'>
								<MarkIcon mark={tutorialMark} started={doneCount > 0 || tutorials!.some((t) => t.state === 'started')} />
								{ tutorialsDoneText(tutorials) }
							</span>
						) : null }
					</button>
				) : (
					<Link className='study-item' to={loginUrl(pagePath)}>
						<span className='study-item-label'><LockIcon />Tutorials</span>
						<span className='study-item-count'>{ tutorialCount }</span>
						<SignedOutStatus />
					</Link>
				) }
			</div>

			{ signedIn ? null : (
				<p className='study-note'>
					Reading is open to everyone. <Link to={loginUrl(pagePath)}>Sign in</Link> to work through this
					chapter&apos;s practice and save your progress.
				</p>
			) }

			{ signedIn && tutorialsOpen ? (
				<section id='chapter-tutorials' className='chapter-tutorials' aria-label='Excel tutorials for this chapter'>
					<ul>
						{ tutorialList.map((t) => (
							<li key={t.code}>
								<span>
									<Link to={t.href}>{ t.title }</Link>
									<span className='chapter-tutorials-desc'>{ t.description }</span>
								</span>
								{ tutorials ? (
									<span className='chapter-tutorials-state'>
										<MarkIcon mark={t.state === 'done' ? 'green' : 'none'} started={t.state === 'started'} />
										{ t.state === 'done'
											? `Done · best ${t.grade}%`
											: t.inProgressId !== null
												? 'In progress'
												: t.grade !== null ? `Best ${t.grade}%` : 'Not started' }
									</span>
								) : <span /> }
							</li>
						)) }
					</ul>
				</section>
			) : null }
		</>
	);
}
