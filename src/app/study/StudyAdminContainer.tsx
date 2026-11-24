import React, { ReactElement, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Breadcrumb, Button, Col, Container, Form, Row, Table } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import { getJson, postJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { chapterUrl } from './studyFormat';

/*
	Admin page for the study system:

	- Items per chapter for every course, with content gaps (a chapter with no
	  terms or no practice questions) and content problems from the item index.
	- Which course hub each section uses.
	- A one-time import of the old quizviews answers into the answer log.
	- Rebuilding every student's chapter marks from the answer log.
*/

interface IOverview {
	courses: {
		course: string;
		title: string;
		chapters: { folder: string; slug: string; title: string; module: string; terms: number; questions: number }[];
		exams: { slug: string; title: string; folders: string[] }[];
	}[];
	problems: string[];
	sections: { idsection: number; code: string; title: string; year: number; term: string; course: string | null }[];
}

interface IMigrateResult {
	imported: number;
	students: number;
	states: number;
	unmatchedRows: number;
	unmatched: { page: string; question: string; rows: number }[];
}

export default function StudyAdminContainer(): ReactElement {
	const [overview, setOverview] = useState<IOverview | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');
	const [messageStyle, setMessageStyle] = useState('danger');
	const [migrating, setMigrating] = useState(false);
	const [migration, setMigration] = useState<IMigrateResult | null>(null);
	const [rebuilding, setRebuilding] = useState(false);
	const [rebuilt, setRebuilt] = useState<{ students: number; marks: number } | null>(null);

	const load = (): void => {
		setIsLoading(true);
		getJson<IOverview>('/api/study/admin/overview', { action: 'load the study overview' })
			.then((json) => { setOverview(json); setIsLoading(false); })
			.catch((e) => { setMessage(e.message); setMessageStyle('danger'); setIsLoading(false); });
	};

	useEffect(load, []);

	const linkSection = (idsection: number, course: string): void => {
		postJson('/api/study/admin/section-course', { idsection, course: course || null }, { action: 'link the section' })
			.then(() => { setMessage('Section updated.'); setMessageStyle('success'); load(); })
			.catch((e) => { setMessage(e.message); setMessageStyle('danger'); });
	};

	const migrate = (): void => {
		setMigrating(true);
		postJson<IMigrateResult>('/api/study/admin/migrate-quizviews', {}, { action: 'import the old quiz answers' })
			.then((json) => { setMigration(json); setMigrating(false); })
			.catch((e) => { setMessage(e.message); setMessageStyle('danger'); setMigrating(false); });
	};

	const rebuildMarks = (): void => {
		setRebuilding(true);
		postJson<{ students: number; marks: number }>('/api/study/admin/rebuild-marks', {}, { action: 'rebuild the marks' })
			.then((json) => { setRebuilt(json); setRebuilding(false); })
			.catch((e) => { setMessage(e.message); setMessageStyle('danger'); setRebuilding(false); });
	};

	return (
		<Container fluid>
			<Row><Col>
				<ForceLogin />
				<Breadcrumb>
					<Breadcrumb.Item linkAs={Link} linkProps={{ to: '/admin' }}>Admin</Breadcrumb.Item>
					<Breadcrumb.Item active>Study system</Breadcrumb.Item>
				</Breadcrumb>
				<h3>Study system</h3>
				<Message message={message} style={messageStyle} />
				<Loading loading={isLoading} />

				{ overview && overview.problems.length > 0 ? (
					<Alert variant='warning'>
						<div className='fw-bold'>Content problems</div>
						<ul style={{ marginBottom: 0 }}>{ overview.problems.map((p) => <li key={p}>{ p }</li>) }</ul>
					</Alert>
				) : null }

				<div className='h5' style={{ marginTop: 20 }}>Sections</div>
				<p className='small text-muted'>
					Which course hub each section uses. Students see that course first on their dashboard,
					and the instructor view opens it. Students can still pick any course.
				</p>
				{ overview ? (
					<Table size='sm' style={{ maxWidth: 800 }}>
						<thead><tr><th>Section</th><th>Term</th><th>Course</th></tr></thead>
						<tbody>
							{ overview.sections.map((s) => (
								<tr key={s.idsection}>
									<td>{ s.title || s.code } <span className='text-muted small'>({ s.code })</span></td>
									<td>{ s.term } { s.year }</td>
									<td>
										<Form.Select size='sm' value={s.course ?? ''} aria-label={`Course for ${s.code}`}
											onChange={(e) => linkSection(s.idsection, e.target.value)}>
											<option value=''>Not linked</option>
											{ overview.courses.map((c) => <option key={c.course} value={c.course}>{ c.title }</option>) }
										</Form.Select>
									</td>
								</tr>
							)) }
						</tbody>
					</Table>
				) : null }

				<div className='h5' style={{ marginTop: 20 }}>Import old quiz answers</div>
				<p className='small text-muted'>
					Copies answers from the old quizviews table into the answer log, matching each one to a question
					by its page and question text, then rebuilds those students' review schedules. Safe to run again:
					rows already imported are skipped.
				</p>
				<Button variant='outline-primary' onClick={migrate} disabled={migrating}>
					{ migrating ? 'Importing…' : 'Import quizviews answers' }
				</Button>
				{ migration ? (
					<div style={{ marginTop: 10 }}>
						<p>
							Imported { migration.imported } answers for { migration.students } students
							({ migration.states } review schedules rebuilt). { migration.unmatchedRows } rows matched no current question.
						</p>
						{ migration.unmatched.length > 0 ? (
							<Table size='sm' style={{ fontSize: 13 }}>
								<thead><tr><th>Page</th><th>Question</th><th>Rows</th></tr></thead>
								<tbody>
									{ migration.unmatched.map((u) => (
										<tr key={`${u.page}|${u.question}`}><td>{ u.page }</td><td>{ u.question }</td><td>{ u.rows }</td></tr>
									)) }
								</tbody>
							</Table>
						) : null }
					</div>
				) : null }

				<div className='h5' style={{ marginTop: 20 }}>Rebuild chapter marks</div>
				<p className='small text-muted'>
					Recomputes when each student last finished each chapter level, from their level answers.
					This ran once when marks were added; run it again only if marks look wrong.
					A later finish from a review is kept.
				</p>
				<Button variant='outline-primary' onClick={rebuildMarks} disabled={rebuilding}>
					{ rebuilding ? 'Rebuilding…' : 'Rebuild marks' }
				</Button>
				{ rebuilt ? <p style={{ marginTop: 10 }}>Rebuilt { rebuilt.marks } marks for { rebuilt.students } students.</p> : null }

				{ overview ? overview.courses.map((course) => (
					<div key={course.course} style={{ marginTop: 30 }}>
						<div className='h5'>{ course.title }</div>
						<p className='small text-muted'>
							{ course.chapters.length } chapters, { course.chapters.reduce((n, c) => n + c.terms, 0) } terms,
							{ ' ' }{ course.chapters.reduce((n, c) => n + c.questions, 0) } questions.
							A chapter with no terms or no questions only shows the level it has content for.
						</p>
						<Table size='sm' style={{ maxWidth: 900, fontSize: 13 }}>
							<thead><tr><th>Module</th><th>Chapter</th><th>Terms</th><th>Questions</th></tr></thead>
							<tbody>
								{ course.chapters.map((c) => (
									<tr key={c.folder}>
										<td className='text-muted'>{ c.module }</td>
										<td><Link to={chapterUrl(c.slug)}>{ c.folder }</Link> { c.title }</td>
										<td className={c.terms === 0 ? 'text-warning' : undefined}>{ c.terms === 0 ? 'none' : c.terms }</td>
										<td className={c.questions === 0 ? 'text-warning' : undefined}>{ c.questions === 0 ? 'none' : c.questions }</td>
									</tr>
								)) }
							</tbody>
						</Table>
					</div>
				)) : null }
			</Col></Row>
		</Container>
	);
}
