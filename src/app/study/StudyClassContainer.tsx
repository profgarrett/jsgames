import React, { ReactElement, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb, Col, Container, Form, Row, Table } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import { getJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { getUserFromBrowser } from '../components/Authentication';
import iSection from '../pages/iSection';
import { faculty_sections } from '../if/ClassProgressContainer';
import { format_section_label } from '../home/EnrolledSectionsBanner';
import { formatRatio, formatReviewWeek, chapterUrl, REVIEW_SETTING_LABELS } from './studyFormat';

/*
	Instructor view of one section's self-study: who has worked through which
	chapters, how the weekly term reviews are going, and which items the class
	keeps missing. No grades, rosters or gradebook exports -- grading happens
	in the LMS.
*/

interface IClassResponse {
	section: { idsection: number; code: string; title: string; year: number; term: string; course: string | null };
	courses: { course: string; title: string }[];
	course: string | null;
	chapters?: { folder: string; slug: string; title: string; week: string; terms: number; questions: number }[];
	students?: { iduser: number; username: string; nickname: string | null; chapters: Record<string, { d: number; q: number }> }[];
	weekly?: { week: string; setting: string; students: number; firstTryCorrect: number; firstTryTotal: number }[];
	items?: {
		item_id: string; kind: string; label: string; folder: string; chapterSlug: string;
		firstTryCorrect: number; firstTryTotal: number; stubbornStudents: number;
	}[];
}

// Background for a grid cell by share complete.
const cellColor = (done: number, total: number): string | undefined => {
	if (total === 0 || done === 0) return undefined;
	if (done >= total) return '#e5f4e4';
	return '#e7f1fb';
};

export default function StudyClassContainer(): ReactElement {
	const { _idsection } = useParams();
	const [sections, setSections] = useState<iSection[]>([]);
	const [idsection, setIdsection] = useState<number | null>(_idsection ? Number(_idsection) : null);
	const [course, setCourse] = useState('');
	const [data, setData] = useState<IClassResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');
	const isAdmin = getUserFromBrowser().isAdmin;

	// Sections this user teaches (the admin sees every section).
	useEffect(() => {
		const url = isAdmin ? '/api/admin/sections' : '/api/sections';
		getJson<iSection[]>(url, { action: 'load your sections' })
			.then((json) => {
				const list = isAdmin ? json : faculty_sections(json);
				setSections(list);
				if (idsection === null && list.length > 0) setIdsection(list[0].idsection);
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isAdmin]);

	useEffect(() => {
		if (idsection === null) return;
		setIsLoading(true);
		const params = new URLSearchParams({ idsection: String(idsection) });
		if (course) params.set('course', course);
		getJson<IClassResponse>(`/api/study/class?${params.toString()}`, { action: 'load study progress' })
			.then((json) => {
				setData(json);
				setMessage('');
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	}, [idsection, course]);

	const chapters = data?.chapters ?? [];
	const students = data?.students ?? [];

	return (
		<Container fluid>
			<Row><Col>
				<ForceLogin />
				<Breadcrumb>
					<Breadcrumb.Item linkAs={Link} linkProps={{ to: '/' }}>Home</Breadcrumb.Item>
					<Breadcrumb.Item active>Study progress</Breadcrumb.Item>
				</Breadcrumb>
				<h3>Study progress</h3>
				<p className='small text-muted'>
					How the class is using self-study, and which items cause trouble. Nothing here is a grade;
					grading happens in the LMS.
				</p>

				<div className='d-flex flex-wrap' style={{ gap: 12, marginBottom: 15 }}>
					<Form.Select style={{ width: 'auto' }} aria-label='Section' value={idsection ?? ''}
						onChange={(e) => { setIdsection(Number(e.target.value)); setCourse(''); }}>
						{ sections.map((s) => <option key={s.idsection} value={s.idsection}>{ format_section_label(s) }</option>) }
					</Form.Select>
					{ data ? (
						<Form.Select style={{ width: 'auto' }} aria-label='Course' value={data.course ?? ''}
							onChange={(e) => setCourse(e.target.value)}>
							{ data.course === null ? <option value=''>Pick a course</option> : null }
							{ data.courses.map((c) => <option key={c.course} value={c.course}>{ c.title }</option>) }
						</Form.Select>
					) : null }
				</div>

				<Message message={message} style='danger' />
				<Loading loading={isLoading} />
				{ sections.length === 0 && !isLoading ? <p>You are not recorded as faculty on any section.</p> : null }
				{ data && data.course === null ? (
					<p>This section is not linked to a course yet. Pick one above, or link it on the admin study page.</p>
				) : null }

				{ data && data.course !== null ? (
					<>
						<div className='h5'>Class progress</div>
						<p className='small text-muted'>
							Each cell: definitions, then multiple-choice questions answered correctly at least once.
							Green is complete.
						</p>
						{ students.length === 0 ? <p>No students in this section.</p> : (
							<Table size='sm' bordered responsive style={{ fontSize: 13 }}>
								<thead>
									<tr>
										<th>Student</th>
										{ chapters.map((c) => <th key={c.folder} title={c.title}>{ c.folder.replace(/-.*$/, '') }</th>) }
									</tr>
								</thead>
								<tbody>
									{ students.map((s) => (
										<tr key={s.iduser}>
											<td>
												<Link to={`/study/student/${s.iduser}?course=${encodeURIComponent(data.course ?? '')}`}>
													{ s.nickname || s.username }
												</Link>
											</td>
											{ chapters.map((c) => {
												const cell = s.chapters[c.folder] ?? { d: 0, q: 0 };
												const done = cell.d + cell.q;
												const total = c.terms + c.questions;
												return (
													<td key={c.folder} style={{ background: cellColor(done, total), whiteSpace: 'nowrap' }}
														title={`${c.title}: ${cell.d}/${c.terms} definitions, ${cell.q}/${c.questions} questions`}>
														{ done === 0 ? '' : `${cell.d}/${c.terms} · ${cell.q}/${c.questions}` }
													</td>
												);
											}) }
										</tr>
									)) }
								</tbody>
							</Table>
						) }

						<div className='h5' style={{ marginTop: 25 }}>Weekly review activity</div>
						{ (data.weekly ?? []).length === 0 ? <p className='small text-muted'>No weekly reviews yet.</p> : (
							<Table size='sm' style={{ maxWidth: 700 }}>
								<thead><tr><th>Week</th><th>Review</th><th>Students</th><th>Class first try</th></tr></thead>
								<tbody>
									{ (data.weekly ?? []).map((w) => (
										<tr key={`${w.week}-${w.setting}`}>
											<td>{ formatReviewWeek(w.week) }</td>
											<td>{ REVIEW_SETTING_LABELS[w.setting] ?? w.setting }</td>
											<td>{ w.students } of { students.length }</td>
											<td>{ formatRatio(w.firstTryCorrect, w.firstTryTotal) }</td>
										</tr>
									)) }
								</tbody>
							</Table>
						) }

						<div className='h5' style={{ marginTop: 25 }}>Items the class keeps missing</div>
						<p className='small text-muted'>
							Lowest first-try share first. Stubborn means a student has missed it four or more times;
							these may need rewording.
						</p>
						{ (data.items ?? []).length === 0 ? <p className='small text-muted'>No answers yet.</p> : (
							<Table size='sm'>
								<thead><tr><th>Item</th><th>Chapter</th><th>First try</th><th>Stubborn for</th></tr></thead>
								<tbody>
									{ (data.items ?? []).map((item) => (
										<tr key={item.item_id}>
											<td>{ item.kind === 'term' ? <span className='text-muted'>Term: </span> : null }{ item.label }</td>
											<td><Link to={chapterUrl(item.chapterSlug)}>{ item.folder }</Link></td>
											<td>{ formatRatio(item.firstTryCorrect, item.firstTryTotal) } <span className='text-muted'>({ item.firstTryTotal })</span></td>
											<td>{ item.stubbornStudents > 0 ? `${item.stubbornStudents} student${item.stubbornStudents === 1 ? '' : 's'}` : '' }</td>
										</tr>
									)) }
								</tbody>
							</Table>
						) }
					</>
				) : null }
			</Col></Row>
		</Container>
	);
}
