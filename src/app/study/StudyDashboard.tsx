import React, { ReactElement, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Col, Form, Row, Table } from 'react-bootstrap';

import { getJson, postJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { getUserFromBrowser } from '../components/Authentication';
import { IChapterSummary, IDashboard, IElementSummary } from '../../shared/studyPlan';
import { levelOfElement } from '../../shared/studyMarks';
import {
	formatShare, elementStatus, levelFirstTryText, sessionUrl, reviewUrl, chapterUrl, loadStoredCourse, storeCourse,
} from './studyFormat';
import MarkIcon, { MarkLegend } from './MarkIcon';

/*
	The student dashboard: chapter marks and status for self-study, one course
	at a time. Shown at the top of the logged-in home page (HomeLoggedIn.tsx),
	and to instructors as a student drill-down (StudyStudentContainer.tsx).

	Each chapter's Definitions and Multiple choice carry a mark, shown as an
	icon (MarkIcon.tsx): not done, done this week, review, review overdue, or
	redo (done 3+ weeks ago). One Review button covers everything due for
	review or overdue. Rules: src/shared/studyMarks.ts.

	For self-evaluation only: nothing on it is a grade, and no date on it is a
	deadline. Every level and review can be opened at any time.
*/

// Days the admin-only buttons move your own history back or forward: one mark step.
const SHIFT_DAYS = 7;

interface ICourseOption {
	course: string;
	title: string;
}

interface IDashboardResponse extends IDashboard {
	student: { iduser: number; username: string; nickname: string | null } | null;
}

interface IStudyDashboardProps {
	// Instructor drill-down: whose dashboard to show. Omit for the logged-in student.
	iduser?: number;
	// Course to open first (otherwise the last one picked, or a linked section's).
	course?: string;
}

const ElementCell = ({ element, href }: { element: IElementSummary; href: string | null }): ReactElement => {
	if (element.total === 0) return <span className='text-muted'>—</span>;
	const status = elementStatus(element);
	const firstTry = levelFirstTryText(element);
	const body = <><MarkIcon mark={element.mark} started={element.done > 0} />{ status.text }</>;
	return (
		<>
			{ href ? <Link to={href}>{ body }</Link> : body }
			{ status.detail ? <div className='small text-muted'>{ status.detail }</div> : null }
			{ firstTry ? <div className='small text-muted'>{ firstTry }</div> : null }
		</>
	);
};

// Chapters grouped by the hub's Module headings, in hub order.
const groupByModule = (chapters: IChapterSummary[]): { module: string; chapters: IChapterSummary[] }[] => {
	const modules: { module: string; chapters: IChapterSummary[] }[] = [];
	for (const chapter of chapters) {
		let mod = modules[modules.length - 1];
		if (!mod || mod.module !== chapter.module) {
			mod = { module: chapter.module, chapters: [] };
			modules.push(mod);
		}
		mod.chapters.push(chapter);
	}
	return modules;
};

export default function StudyDashboard({ iduser, course: initialCourse }: IStudyDashboardProps): ReactElement | null {
	const [courses, setCourses] = useState<ICourseOption[]>([]);
	const [course, setCourse] = useState('');
	const [dashboard, setDashboard] = useState<IDashboardResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');
	const [notice, setNotice] = useState('');
	// Bumped to load the dashboard again (after moving history).
	const [reloads, setReloads] = useState(0);
	// The days being moved while a move is saving (negative = forward), else null.
	const [shifting, setShifting] = useState<number | null>(null);

	const isSelf = typeof iduser === 'undefined';
	const isAdmin = getUserFromBrowser().isAdmin;

	// Which courses exist, and which to open.
	useEffect(() => {
		getJson<{ courses: ICourseOption[]; linked: string[]; default: string | null }>('/api/study/courses', { action: 'load your courses' })
			.then((json) => {
				setCourses(json.courses);
				const known = (c: string): boolean => json.courses.some((x) => x.course === c);
				const stored = isSelf ? loadStoredCourse() : '';
				const pick = [initialCourse ?? '', stored, json.default ?? ''].find((c) => c && known(c)) ?? '';
				setCourse(pick);
				if (!pick) setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	}, [initialCourse, isSelf]);

	useEffect(() => {
		if (!course) return;
		let cancelled = false;
		setIsLoading(true);
		const params = new URLSearchParams({ course });
		if (!isSelf) params.set('iduser', String(iduser));
		getJson<IDashboardResponse>(`/api/study/dashboard?${params.toString()}`, { action: 'load your study progress' })
			.then((json) => {
				if (cancelled) return;
				setDashboard(json);
				setMessage('');
				setIsLoading(false);
			})
			.catch((e) => {
				if (cancelled) return;
				setMessage(e.message);
				setIsLoading(false);
			});
		return () => { cancelled = true; };
	}, [course, iduser, isSelf, reloads]);

	const changeCourse = (next: string): void => {
		setCourse(next);
		if (isSelf) storeCourse(next);
	};

	/*
		Admin only: move your own study history back a week, to watch marks age,
		or forward (negative days) to undo that. The server refuses to move
		anything into the future.
	*/
	const shiftHistory = (days: number): void => {
		const direction = days > 0 ? 'back' : 'forward';
		setShifting(days);
		setNotice('');
		setMessage('');
		postJson<{ days: number; answers: number; marks: number }>('/api/study/admin/shift-history', { days }, { action: `move your history ${direction}` })
			.then((json) => {
				setNotice(`Moved your study history ${direction} ${Math.abs(json.days)} days (${json.answers} answers, ${json.marks} marks).`);
				setShifting(null);
				setReloads((n) => n + 1);
			})
			.catch((e) => {
				setMessage(e.message);
				setShifting(null);
			});
	};

	const levelLink = (chapter: string, element: IElementSummary): string | null =>
		isSelf && dashboard ? sessionUrl(dashboard.course, levelOfElement(element.element), chapter) : null;

	const reviewButton = !dashboard || dashboard.course !== course ? null : isSelf ? (
		dashboard.reviewCount > 0 ? (
			<Link to={reviewUrl(dashboard.course)}>
				<Button size='sm' variant='primary'>Review ({ dashboard.reviewCount })</Button>
			</Link>
		) : (
			<Button size='sm' variant='outline-secondary' disabled>Nothing to review</Button>
		)
	) : (
		<span className='small text-muted'>{ dashboard.reviewCount } to review</span>
	);

	const header = (
		<div className='d-flex flex-wrap align-items-center' style={{ gap: 12, marginBottom: 10 }}>
			<div className='h5' style={{ margin: 0 }}>
				{ isSelf ? 'Self-study' : `Self-study: ${dashboard?.student?.nickname || dashboard?.student?.username || ''}` }
			</div>
			{ courses.length > 1 ? (
				<Form.Select size='sm' style={{ width: 'auto' }} value={course}
					aria-label='Course' onChange={(e) => changeCourse(e.target.value)}>
					{ course === '' ? <option value=''>Pick a course</option> : null }
					{ courses.map((c) => <option key={c.course} value={c.course}>{ c.title }</option>) }
				</Form.Select>
			) : null }
			{ reviewButton }
			{ isSelf && isAdmin ? (
				<>
					<Button size='sm' variant='outline-secondary' onClick={() => shiftHistory(SHIFT_DAYS)} disabled={shifting !== null}
						title={`Admin only: moves your own study answers and marks back ${SHIFT_DAYS} days, to see how marks age`}>
						{ shifting === SHIFT_DAYS ? 'Moving…' : `Move my history back ${SHIFT_DAYS} days` }
					</Button>
					<Button size='sm' variant='outline-secondary' onClick={() => shiftHistory(-SHIFT_DAYS)} disabled={shifting !== null}
						title={`Admin only: moves your own study answers and marks forward ${SHIFT_DAYS} days, to undo moving back. Never past today.`}>
						{ shifting === -SHIFT_DAYS ? 'Moving…' : `Move my history forward ${SHIFT_DAYS} days` }
					</Button>
				</>
			) : null }
			{ notice ? <span className='small text-success' role='status'>{ notice }</span> : null }
		</div>
	);

	if (!dashboard || isLoading) {
		return (
			<div style={{ marginBottom: 30 }}>
				{ header }
				<Message message={message} style='danger' />
				<Loading loading={isLoading} />
			</div>
		);
	}

	const d = dashboard;
	const nextStepHref = !isSelf || !d.nextStep ? null
		: d.nextStep.kind === 'review' ? reviewUrl(d.course)
			: d.nextStep.chapter ? sessionUrl(d.course, d.nextStep.kind, d.nextStep.chapter) : null;

	return (
		<div style={{ marginBottom: 30 }}>
			{ header }
			<Message message={message} style='danger' />
			<p className='small text-muted'>
				Your marks and status, for self-study. Everything is optional, nothing is locked,
				and nothing here is a grade or a deadline. Grades are recorded in the LMS.
			</p>

			{ d.nextStep ? (
				<div style={{ margin: '10px 0 20px' }}>
					<span className='text-muted'>Suggested next step: </span>
					{ nextStepHref ? <Link to={nextStepHref}>{ d.nextStep.label }</Link> : <span>{ d.nextStep.label }</span> }
				</div>
			) : null }

			<div className='h6' style={{ marginTop: 20 }}>Chapter progress</div>
			<MarkLegend showStarted />
			<Table size='sm' responsive className='study-chapters' style={{ marginTop: 8 }}>
				<thead>
					<tr>
						<th>Chapter</th>
						<th>Definitions</th>
						<th>Multiple choice</th>
						<th>Reading</th>
					</tr>
				</thead>
				<tbody>
					{ groupByModule(d.chapters).map((mod) => (
						<React.Fragment key={`m-${mod.module}`}>
							{ mod.module ? (
								<tr><td colSpan={4} className='fw-bold' style={{ paddingTop: 12 }}>{ mod.module }</td></tr>
							) : null }
							{ mod.chapters.map((c) => (
								<tr key={c.folder}>
									<td><Link to={chapterUrl(c.slug)}>{ c.title }</Link></td>
									<td><ElementCell element={c.definitions} href={levelLink(c.folder, c.definitions)} /></td>
									<td><ElementCell element={c.questions} href={levelLink(c.folder, c.questions)} /></td>
									<td className='text-muted'>{ c.readingMinutes > 0 ? `${c.readingMinutes} min` : '' }</td>
								</tr>
							)) }
						</React.Fragment>
					)) }
				</tbody>
			</Table>
			<p className='small text-muted'>
				A level is done when every term or question in it has been answered correctly. Click a level to do it.
				Reading time is shown for reference and does not count toward progress.
			</p>

			<Row>
				<Col md={6}>
					<div className='h6' style={{ marginTop: 20 }}>Weak spots</div>
					{ d.weakSpots.length === 0 ? <p className='small text-muted'>Nothing missed yet.</p> : (
						<ul className='small'>
							{ d.weakSpots.map((w) => (
								<li key={w.item_id} style={{ marginBottom: 4 }}>
									{ w.label }{' '}
									<span className='text-muted'>(missed { w.missCount }×)</span>{' '}
									<Link to={chapterUrl(w.chapterSlug)}>{ w.stubborn ? 'Re-read this in the chapter' : 'Chapter' }</Link>
								</li>
							)) }
						</ul>
					) }
				</Col>
				<Col md={6}>
					<div className='h6' style={{ marginTop: 20 }}>Exam readiness</div>
					<p className='small text-muted'>Share of the exam&apos;s chapter levels done in the last two weeks.</p>
					{ d.examReadiness.length === 0 ? <p className='small text-muted'>No exam review pages for this course.</p> : (
						<Table size='sm'>
							<tbody>
								{ d.examReadiness.map((e) => (
									<tr key={e.slug}>
										<td><Link to={chapterUrl(e.slug)}>{ e.title }</Link></td>
										<td>{ e.ready === null ? '—' : `${formatShare(e.ready)} ready` }</td>
									</tr>
								)) }
							</tbody>
						</Table>
					) }
				</Col>
			</Row>
		</div>
	);
}
