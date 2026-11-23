import React, { ReactElement, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Col, Form, Row, Table } from 'react-bootstrap';

import { getJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { IChapterSummary, IDashboard, ILevelSummary, StudySessionKind } from '../../shared/studyPlan';
import {
	formatShare, formatRatio, levelStatusText, levelFirstTryText, sessionUrl, chapterUrl,
	formatReviewWeek, REVIEW_SETTING_LABELS, loadStoredCourse, storeCourse,
} from './studyFormat';

/*
	The student dashboard: scores and status for self-study, one course at a
	time. Shown at the top of the logged-in home page (HomeLoggedIn.tsx), and
	to instructors as a student drill-down (StudyStudentContainer.tsx).

	For self-evaluation only: nothing on it is a grade, and no date on it is a
	deadline. Every level and review can be opened at any time.
*/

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

const LevelCell = ({ level, href }: { level: ILevelSummary; href: string | null }): ReactElement => {
	if (level.status === 'none') return <span className='text-muted'>—</span>;
	const status = levelStatusText(level);
	const firstTry = levelFirstTryText(level);
	const variant = level.status === 'complete' ? 'success' : level.status === 'in_progress' ? 'primary' : 'secondary';
	return (
		<>
			{ href
				? <Link to={href}><Badge bg={variant}>{ status }</Badge></Link>
				: <Badge bg={variant}>{ status }</Badge> }
			{ firstTry ? <div className='small text-muted'>{ firstTry }</div> : null }
		</>
	);
};

// Chapters grouped by Module, then Week, in hub order.
const groupChapters = (chapters: IChapterSummary[]): { module: string; weeks: { week: string; isCurrent: boolean; chapters: IChapterSummary[] }[] }[] => {
	const modules: { module: string; weeks: { week: string; isCurrent: boolean; chapters: IChapterSummary[] }[] }[] = [];
	for (const chapter of chapters) {
		let mod = modules[modules.length - 1];
		if (!mod || mod.module !== chapter.module) {
			mod = { module: chapter.module, weeks: [] };
			modules.push(mod);
		}
		let week = mod.weeks[mod.weeks.length - 1];
		if (!week || week.week !== chapter.week) {
			week = { week: chapter.week, isCurrent: chapter.isCurrentWeek, chapters: [] };
			mod.weeks.push(week);
		}
		week.chapters.push(chapter);
	}
	return modules;
};

export default function StudyDashboard({ iduser, course: initialCourse }: IStudyDashboardProps): ReactElement | null {
	const [courses, setCourses] = useState<ICourseOption[]>([]);
	const [course, setCourse] = useState('');
	const [dashboard, setDashboard] = useState<IDashboardResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');

	const isSelf = typeof iduser === 'undefined';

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
		setIsLoading(true);
		const params = new URLSearchParams({ course });
		if (!isSelf) params.set('iduser', String(iduser));
		getJson<IDashboardResponse>(`/api/study/dashboard?${params.toString()}`, { action: 'load your study progress' })
			.then((json) => {
				setDashboard(json);
				setMessage('');
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	}, [course, iduser, isSelf]);

	const changeCourse = (next: string): void => {
		setCourse(next);
		if (isSelf) storeCourse(next);
	};

	const startLink = (kind: StudySessionKind, chapter?: string): string | null =>
		isSelf && dashboard ? sessionUrl(dashboard.course, kind, chapter) : null;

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
			{ dashboard && dashboard.weekLabel ? <span className='text-muted small'>This week: { dashboard.weekLabel }</span> : null }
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

	const reviewCard = (kind: StudySessionKind, title: string, count: number, minutes: number, unit: string, blurb: string): ReactElement => {
		const href = startLink(kind);
		return (
			<Col md={4} style={{ marginBottom: 10 }}>
				<Card style={{ height: '100%' }}>
					<Card.Body>
						<Card.Title as='div' className='h6'>{ title }</Card.Title>
						<div className='h4' style={{ marginBottom: 0 }}>{ count }</div>
						<div className='small text-muted' style={{ marginBottom: 8 }}>
							{ unit }{ count > 0 ? `, about ${minutes} min` : '' }
						</div>
						<div className='small' style={{ marginBottom: 8 }}>{ blurb }</div>
						{ href && count > 0 ? (
							<Link to={href}><Button size='sm' variant='primary'>Start</Button></Link>
						) : href ? (
							<Button size='sm' variant='outline-secondary' disabled>Nothing waiting</Button>
						) : null }
					</Card.Body>
				</Card>
			</Col>
		);
	};

	const nextStepHref = d.nextStep ? startLink(d.nextStep.kind, d.nextStep.chapter) : null;

	return (
		<div style={{ marginBottom: 30 }}>
			{ header }
			<Message message={message} style='danger' />
			<p className='small text-muted'>
				Your scores and status, for self-study. Everything is optional, nothing is locked,
				and nothing here is a grade or a deadline. Grades are recorded in the LMS.
			</p>

			<Row>
				{ reviewCard('daily', 'Daily review', d.review.daily, d.review.dailyMinutes, 'due today',
					'Terms and questions scheduled for today, from every chapter.') }
				{ reviewCard('old_terms', 'Old term review', d.review.oldTerms, d.review.oldTermsMinutes, 'terms waiting',
					'Overdue terms from earlier weeks.') }
				{ reviewCard('new_terms', 'New term refreshing', d.review.newTerms, d.review.newTermsMinutes, 'terms waiting',
					'This week\'s terms, plus earlier terms not yet learned.') }
			</Row>

			{ d.nextStep ? (
				<div style={{ margin: '10px 0 20px' }}>
					<span className='text-muted'>Suggested next step: </span>
					{ nextStepHref
						? <Link to={nextStepHref}>{ d.nextStep.label }</Link>
						: <span>{ d.nextStep.label }</span> }
				</div>
			) : null }

			<div className='h6' style={{ marginTop: 20 }}>Chapter progress</div>
			<Table size='sm' responsive className='study-chapters'>
				<thead>
					<tr>
						<th>Chapter</th>
						<th>Definitions</th>
						<th>Multiple choice</th>
						<th title='Share of the chapter&#39;s terms and questions you still remember (reached the 7-day step and not overdue)'>Memory strength</th>
						<th>Reading</th>
					</tr>
				</thead>
				<tbody>
					{ groupChapters(d.chapters).map((mod) => (
						<React.Fragment key={`m-${mod.module}`}>
							{ mod.module ? (
								<tr><td colSpan={5} className='fw-bold' style={{ paddingTop: 12 }}>{ mod.module }</td></tr>
							) : null }
							{ mod.weeks.map((week) => week.chapters.map((c, i) => (
								<tr key={c.folder} className={week.isCurrent ? 'table-info' : undefined}>
									<td>
										{ i === 0 && week.week ? <div className='small text-muted'>{ week.week }{ week.isCurrent ? ' (this week)' : '' }</div> : null }
										<Link to={chapterUrl(c.slug)}>{ c.title }</Link>
									</td>
									<td><LevelCell level={c.definitions} href={startLink('level1', c.folder)} /></td>
									<td><LevelCell level={c.questions} href={startLink('level2', c.folder)} /></td>
									<td>{ c.strength === null ? <span className='text-muted'>—</span> : `${formatShare(c.strength)} strong` }</td>
									<td className='text-muted'>{ c.readingMinutes > 0 ? `${c.readingMinutes} min` : '' }</td>
								</tr>
							))) }
						</React.Fragment>
					)) }
				</tbody>
			</Table>
			<p className='small text-muted'>
				Completion means answered correctly once; the share under it is how many you got right on the first try.
				Memory strength says whether you still know it. Reading time is shown for reference and does not count toward progress.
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
					{ d.examReadiness.length === 0 ? <p className='small text-muted'>No exam review pages for this course.</p> : (
						<Table size='sm'>
							<tbody>
								{ d.examReadiness.map((e) => (
									<tr key={e.slug}>
										<td><Link to={chapterUrl(e.slug)}>{ e.title }</Link></td>
										<td>{ e.strength === null ? '—' : `${formatShare(e.strength)} strong` }</td>
									</tr>
								)) }
							</tbody>
						</Table>
					) }

					<div className='h6' style={{ marginTop: 20 }}>Weekly term reviews</div>
					{ d.weeklyHistory.length === 0 ? <p className='small text-muted'>No weekly reviews yet.</p> : (
						<Table size='sm'>
							<thead><tr><th>Week</th><th>Review</th><th>Terms</th><th>First try</th></tr></thead>
							<tbody>
								{ d.weeklyHistory.map((w) => (
									<tr key={`${w.week}-${w.setting}`}>
										<td>{ formatReviewWeek(w.week) }</td>
										<td>{ REVIEW_SETTING_LABELS[w.setting] }</td>
										<td>{ w.answered }</td>
										<td>{ formatRatio(w.firstTryCorrect, w.firstTryTotal) }</td>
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
