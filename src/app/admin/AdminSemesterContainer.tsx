import React, { ReactElement, useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Breadcrumb, Button, ButtonGroup, Card, Col, Container, Form, Row, Table } from 'react-bootstrap';
import { ResponsiveBar } from '@nivo/bar';

import { getUserFromBrowser } from '../components/Authentication';
import ForceLogin from '../components/ForceLogin';
import { Loading, Message } from '../components/Misc';

import { sort_sections_for_reports } from './AdminSectionReports';
import { iAdminSection } from './iAdmin';
import {
	build_insights, change, fmt_change, fmt_date, fmt_hour, fmt_hours, fmt_int, fmt_pct,
	DAY_NAMES, SETTING_LABELS } from './semesterInsights';


/*
	End-of-semester report.

	One call to GET /api/admin/semester/report returns everything; this page
	only lays it out. Definitions (what counts as "active", what "active time"
	measures, who is excluded) are documented at the top of app_semester.ts and
	summarized in the "How these numbers are counted" note at the bottom of
	the page, which prints with the report.
*/

const EXCLUDE_KEY = 'semesterReport.exclude';

const JSON_HEADERS = { 'Accept': 'application/json', 'Content-Type': 'application/json' };

// Chart colors: one series = one blue; last year is a recessive neutral.
const SERIES = '#257de0';
const PRIOR = '#b5b5b5';

type Term = 'Spring' | 'Summer' | 'Fall';

// Editable defaults; the date inputs are what the report actually uses.
export function term_dates( term: Term, year: number ): { start: string, end: string } {
	if( term === 'Spring' ) return { start: `${year}-01-05`, end: `${year}-05-15` };
	if( term === 'Summer' ) return { start: `${year}-05-16`, end: `${year}-08-14` };
	return { start: `${year}-08-15`, end: `${year}-12-20` };
}

export function current_term( now: Date = new Date() ): { term: Term, year: number } {
	const m = now.getMonth() + 1, d = now.getDate();
	if( m < 5 || (m === 5 && d <= 15) ) return { term: 'Spring', year: now.getFullYear() };
	if( m < 8 || (m === 8 && d <= 14) ) return { term: 'Summer', year: now.getFullYear() };
	return { term: 'Fall', year: now.getFullYear() };
}

function csv_cell( v: any ): string {
	if( v === null || v === undefined ) return '';
	const s = String(v);
	return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function to_csv( rows: any[], cols: Array<[string, (r: any) => any]> ): string {
	return [cols.map(c => csv_cell(c[0])).join(','),
		...rows.map(r => cols.map(c => csv_cell(c[1](r))).join(','))].join('\n');
}

function download( name: string, text: string ): void {
	const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function error_from_response( response: Response ): Promise<string> {
	try {
		const json = await response.json();
		if( json && typeof json.error === 'string' ) return json.error;
	} catch { /* no body */ }
	if( response.status === 401 || response.status === 403 )
		return 'Not authorized. You must be logged in as the site administrator.';
	return 'Request failed (' + response.status + ')';
}


////////////////////////////////////////////////////////////////////////
//  Small pieces
////////////////////////////////////////////////////////////////////////


function Stat( props: { label: string, value: string, now?: number, before?: number, note?: string } ): ReactElement {
	// No comparison at all when last year has nothing in it (e.g. the first term tracked).
	const c = props.now !== undefined && props.before !== undefined && props.before > 0 ? change(props.now, props.before) : undefined;
	return (
		<Card className='h-100'>
			<Card.Body className='py-2'>
				<div className='text-muted' style={{ fontSize: '80%' }}>{ props.label }</div>
				<div style={{ fontSize: '1.7rem', fontWeight: 600, lineHeight: 1.2 }}>{ props.value }</div>
				{ c !== undefined &&
					<div style={{ fontSize: '80%' }} className='text-muted'>
						<span style={{ fontWeight: 600, color: c === null ? undefined : c >= 0 ? '#0a7a2a' : '#b3261e' }}>
							{ c === null ? '' : (c >= 0 ? '▲ ' : '▼ ') }{ fmt_change(c) }
						</span>{ ' ' }vs. last year
					</div>
				}
				{ props.note && <div style={{ fontSize: '80%' }} className='text-muted'>{ props.note }</div> }
			</Card.Body>
		</Card>
	);
}

function Tip( props: { title: string, lines: string[] } ): ReactElement {
	return (
		<div style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 4, padding: '6px 8px', fontSize: 12, boxShadow: '0 1px 4px rgba(0,0,0,.12)' }}>
			<div style={{ fontWeight: 600 }}>{ props.title }</div>
			{ props.lines.map((l, i) => <div key={i}>{ l }</div>) }
		</div>
	);
}

const AXIS = { tickSize: 0, tickPadding: 6 };
const THEME = {
	text: { fontSize: 11, fill: '#555' },
	grid: { line: { stroke: '#eee', strokeWidth: 1 } },
	axis: { domain: { line: { stroke: '#ccc', strokeWidth: 1 } } },
};

function WeeklyChart( props: { weekly: any[], field: 'users' | 'secs', label: string } ): ReactElement {
	const data = props.weekly.map(w => ({
		week: fmt_date(w.week),
		value: props.field === 'secs' ? Math.round(w.secs / 360) / 10 : w.users,
		raw: w,
	}));
	const every = Math.max(1, Math.ceil(data.length / 9));
	return (
		<div style={{ height: 220 }} role='img' aria-label={ props.label + ' by week' }>
			<ResponsiveBar
				data={ data }
				keys={ ['value'] }
				indexBy='week'
				margin={{ top: 10, right: 10, bottom: 30, left: 44 }}
				padding={ 0.25 }
				colors={ [SERIES] }
				borderRadius={ 2 }
				enableLabel={ false }
				theme={ THEME }
				axisLeft={{ ...AXIS, tickValues: 4 }}
				axisBottom={{ ...AXIS, format: (v: any) => data.findIndex(d => d.week === v) % every === 0 ? v : '' }}
				gridYValues={ 4 }
				tooltip={ ({ data: d }: any) => (
					<Tip title={ 'Week of ' + d.week } lines={[
						fmt_int(d.raw.users) + ' active students',
						fmt_hours(d.raw.secs) + ' hours reading',
						fmt_int(d.raw.answers) + ' answers',
					]} />
				)}
			/>
		</div>
	);
}

function EngagementChart( props: { now: any[], before: any[] | null } ): ReactElement {
	const before = props.before;
	const keys = before ? ['This term', 'Last year'] : ['This term'];
	const data = props.now.map((b, i) => ({ bucket: b.label, 'This term': b.users, 'Last year': before ? before[i]?.users ?? 0 : 0 }));
	return (
		<div style={{ height: 220 }} role='img' aria-label='Students by number of active days, this term vs. last year'>
			<ResponsiveBar
				data={ data }
				keys={ keys }
				indexBy='bucket'
				groupMode='grouped'
				margin={{ top: 10, right: 10, bottom: 50, left: 44 }}
				padding={ 0.3 }
				innerPadding={ 2 }
				colors={ [SERIES, PRIOR] }
				borderRadius={ 2 }
				enableLabel={ false }
				theme={ THEME }
				axisLeft={{ ...AXIS, tickValues: 4 }}
				axisBottom={ AXIS }
				gridYValues={ 4 }
				legends={ before ? [{ dataFrom: 'keys', anchor: 'bottom', direction: 'row', translateY: 46, itemWidth: 90, itemHeight: 14, symbolSize: 10 }] : [] }
				tooltip={ ({ id, value, indexValue }: any) => (
					<Tip title={ String(indexValue) } lines={[ id + ': ' + fmt_int(value) + ' students' ]} />
				)}
			/>
		</div>
	);
}

function Heatmap( props: { grid: number[][] } ): ReactElement {
	const max = Math.max(1, ...props.grid.flat());
	const hours = Array.from({ length: 24 }, (_, h) => h);
	return (
		<div style={{ overflowX: 'auto' }}>
			<table style={{ borderCollapse: 'separate', borderSpacing: 2, fontSize: 11 }}
					aria-label='Active students by day of week and hour'>
				<thead>
					<tr>
						<th></th>
						{ hours.map(h => <th key={h} style={{ fontWeight: 400, color: '#666', textAlign: 'center', width: 26 }}>
							{ h % 3 === 0 ? fmt_hour(h) : '' }</th>) }
					</tr>
				</thead>
				<tbody>
					{ props.grid.map((row, d) => (
						<tr key={d}>
							<th style={{ fontWeight: 400, color: '#666', paddingRight: 6 }}>{ DAY_NAMES[d].slice(0, 3) }</th>
							{ row.map((v, h) => (
								<td key={h}
									title={ `${DAY_NAMES[d]} ${fmt_hour(h)}: ${fmt_int(v)} student-sessions` }
									style={{ width: 26, height: 20, borderRadius: 3,
										background: v === 0 ? '#f4f4f4' : `rgba(37,125,224,${0.12 + 0.88 * v / max})` }} />
							))}
						</tr>
					))}
				</tbody>
			</table>
			<div className='text-muted' style={{ fontSize: '80%' }}>
				Darker = more students active in that hour (Eastern time). Hover a cell for the count.
			</div>
		</div>
	);
}

function MiniBar( props: { value: number, max: number } ): ReactElement {
	const w = props.max > 0 ? Math.max(props.value > 0 ? 2 : 0, 100 * props.value / props.max) : 0;
	return (
		<div style={{ background: '#f1f1f1', height: 8, borderRadius: 4, minWidth: 80 }}>
			<div style={{ width: w + '%', height: 8, borderRadius: 4, background: SERIES }} />
		</div>
	);
}


////////////////////////////////////////////////////////////////////////
//  Page
////////////////////////////////////////////////////////////////////////


type StudentFilter = 'all' | 'faded' | 'never' | 'new' | 'top';

export default function AdminSemesterContainer(): ReactElement {
	const initial = current_term();
	const [term, setTerm] = useState<Term>(initial.term);
	const [year, setYear] = useState(initial.year);
	const [start, setStart] = useState(term_dates(initial.term, initial.year).start);
	const [end, setEnd] = useState(term_dates(initial.term, initial.year).end);
	const [idsections, setIdsections] = useState<string[]>([]);
	const [includeStaff, setIncludeStaff] = useState(false);
	// Remembered in this browser: the same accounts need leaving out every term.
	const [exclude, setExclude] = useState<string>(() => {
		try { return window.localStorage.getItem(EXCLUDE_KEY) ?? ''; } catch { return ''; }
	});

	const [sections, setSections] = useState<iAdminSection[]>([]);
	const [report, setReport] = useState<any>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [message, setMessage] = useState('');
	const [openCourse, setOpenCourse] = useState<string | null>(null);
	const [studentFilter, setStudentFilter] = useState<StudentFilter>('all');
	const [studentSearch, setStudentSearch] = useState('');

	const [isAdmin, setIsAdmin] = useState(getUserFromBrowser().isAdmin);
	useEffect(() => { setIsAdmin(getUserFromBrowser().isAdmin); }, []);

	useEffect(() => {
		if( !isAdmin ) return;
		fetch('/api/admin/sections', { credentials: 'include', headers: JSON_HEADERS })
			.then(r => r.ok ? r.json() : [])
			.then(setSections)
			.catch(() => setSections([]));
	}, [isAdmin]);

	const pickTerm = (t: Term, y: number): void => {
		setTerm(t); setYear(y);
		const d = term_dates(t, y);
		setStart(d.start); setEnd(d.end);
	};

	const load = async (): Promise<void> => {
		setIsLoading(true);
		setMessage('');
		try {
			const args = ['start=' + encodeURIComponent(start), 'end=' + encodeURIComponent(end)];
			if( idsections.length > 0 ) args.push('idsection=' + encodeURIComponent(idsections.join(',')));
			if( includeStaff ) args.push('include_staff=1');
			if( exclude.trim() !== '' ) args.push('exclude=' + encodeURIComponent(exclude.trim()));
			try { window.localStorage.setItem(EXCLUDE_KEY, exclude.trim()); } catch { /* storage unavailable */ }
			const response = await fetch('/api/admin/semester/report?' + args.join('&'),
				{ credentials: 'include', headers: JSON_HEADERS });
			if( !response.ok ) throw new Error(await error_from_response(response));
			setReport(await response.json());
			setOpenCourse(null);
		} catch (e: any) {
			setReport(null);
			setMessage(e.message);
		} finally {
			setIsLoading(false);
		}
	};

	const insights = useMemo(() => build_insights(report), [report]);

	const crumbs = (
		<Breadcrumb className='d-print-none'>
			<Breadcrumb.Item href='/'>Home</Breadcrumb.Item>
			<Breadcrumb.Item href='/admin'>Admin</Breadcrumb.Item>
			<Breadcrumb.Item active>Semester report</Breadcrumb.Item>
		</Breadcrumb>
	);

	if( !isAdmin ) {
		return (
			<Container fluid><Row><Col>
				<ForceLogin />
				{ crumbs }
				<h3>Semester report</h3>
				<Alert variant='warning'>This page is only available to the site administrator.</Alert>
			</Col></Row></Container>
		);
	}

	const years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
	const sorted_sections = sort_sections_for_reports(sections);

	const c = report?.current, p = report?.prior;
	const students: any[] = report?.students ?? [];
	const shown_students = students.filter(s => {
		if( studentFilter === 'faded' && !s.faded ) return false;
		if( studentFilter === 'never' && !s.never_active ) return false;
		if( studentFilter === 'new' && !s.new_account ) return false;
		if( studentSearch.trim() !== '' ) {
			const q = studentSearch.trim().toLowerCase();
			if( !s.username.toLowerCase().includes(q) && !(s.nickname ?? '').toLowerCase().includes(q) ) return false;
		}
		return true;
	}).slice(0, studentFilter === 'top' ? 25 : 1000);

	const export_students = (): void => download(`semester-students-${start}-to-${end}.csv`, to_csv(students, [
		['username', s => s.username], ['name', s => s.nickname], ['sections', s => s.sections.join(' ')],
		['active_days', s => s.active_days], ['active_minutes', s => Math.round(s.secs / 60)],
		['page_visits', s => s.views], ['answers', s => s.answers],
		['accuracy', s => s.accuracy === null ? '' : s.accuracy.toFixed(3)],
		['excel_levels_completed', s => s.levels_completed], ['live_quizzes', s => s.live],
		['first_active', s => s.first_day], ['last_active', s => s.last_day],
		['new_account', s => s.new_account ? 1 : 0], ['never_active', s => s.never_active ? 1 : 0], ['faded', s => s.faded ? 1 : 0],
	]));

	const export_summary = (): void => {
		const rows: any[] = [
			['Active students', c.active_users, p.active_users],
			['New accounts', c.new_users, ''],
			['Engaged reading hours', (c.active_seconds / 3600).toFixed(1), (p.active_seconds / 3600).toFixed(1)],
			['Page visits', c.views, p.views],
			['Practice answers', c.answers, p.answers],
			['Accuracy', c.accuracy, p.accuracy],
			['First-try accuracy', c.first_try_accuracy, p.first_try_accuracy],
			['Excel levels completed', c.levels_completed, p.levels_completed],
			['Live quiz joins', c.live_joins, p.live_joins],
			['Median active days per student', c.median_active_days, p.median_active_days],
			['Median engaged minutes per student', c.median_active_minutes.toFixed(1), p.median_active_minutes.toFixed(1)],
			['Enrolled students (reported sections)', c.enrolled_students, ''],
			['Enrolled students who were active', c.enrolled_active, ''],
		];
		const weeks = report.weekly.map((w: any) => [`Week of ${w.week}: active students`, w.users, '']);
		download(`semester-summary-${start}-to-${end}.csv`, to_csv([...rows, ...weeks], [
			['metric', r => r[0]], [`${start} to ${end}`, r => r[1]], [`${report.compare.start} to ${report.compare.end}`, r => r[2]],
		]));
	};

	const max_course_secs = Math.max(1, ...(report?.courses ?? []).map((x: any) => x.secs));

	return (
		<Container fluid className='semester-report'>
			<style>{`
				@media print {
					.semester-report .card { break-inside: avoid; }
					.semester-report { font-size: 12px; }
				}
				.semester-report h4 { margin-top: 1.6rem; }
			`}</style>
			<Row><Col>
				<ForceLogin />
				{ crumbs }
				<h3>Semester report</h3>

				<Card className='mb-3 d-print-none'>
					<Card.Body>
						<Form onSubmit={ e => { e.preventDefault(); void load(); } }>
							<Row className='g-2 align-items-end'>
								<Col md='auto'>
									<Form.Label className='mb-1'>Term</Form.Label><br />
									<ButtonGroup size='sm'>
										{ (['Spring', 'Summer', 'Fall'] as Term[]).map(t => (
											<Button key={t} variant={ term === t ? 'secondary' : 'outline-secondary' }
												onClick={ () => pickTerm(t, year) }>{ t }</Button>
										))}
									</ButtonGroup>
								</Col>
								<Col md='auto'>
									<Form.Label className='mb-1'>Year</Form.Label>
									<Form.Select size='sm' value={ year } onChange={ e => pickTerm(term, Number(e.target.value)) }>
										{ years.map(y => <option key={y} value={y}>{y}</option>) }
									</Form.Select>
								</Col>
								<Col md={2}>
									<Form.Label className='mb-1'>From</Form.Label>
									<Form.Control size='sm' type='date' value={ start } onChange={ e => setStart(e.target.value) } />
								</Col>
								<Col md={2}>
									<Form.Label className='mb-1'>To</Form.Label>
									<Form.Control size='sm' type='date' value={ end } onChange={ e => setEnd(e.target.value) } />
								</Col>
								<Col md={3}>
									<Form.Label className='mb-1'>Sections <span className='text-muted'>(none selected = everyone)</span></Form.Label>
									<Form.Select size='sm' multiple value={ idsections } style={{ height: 70 }}
										onChange={ e => setIdsections(Array.from((e.target as HTMLSelectElement).selectedOptions).map(o => o.value)) }>
										{ sorted_sections.map(s => (
											<option key={ s.idsection } value={ String(s.idsection) }>
												{ s.code } — { s.title } ({ s.term } { s.year })
											</option>
										))}
									</Form.Select>
								</Col>
								<Col md='auto'>
									<Button type='submit' size='sm' disabled={ isLoading }>Build report</Button>
								</Col>
							</Row>
							<Row className='g-2 mt-1 align-items-center'>
								<Col md='auto'>
									<Form.Check type='checkbox' id='semester_staff'
										label='Include faculty / non-student accounts'
										checked={ includeStaff } onChange={ e => setIncludeStaff(e.target.checked) } />
								</Col>
								<Col md={6}>
									<Form.Control size='sm' value={ exclude } onChange={ e => setExclude(e.target.value) }
										placeholder='Also exclude usernames (comma-separated), e.g. your other accounts' />
								</Col>
							</Row>
						</Form>
					</Card.Body>
				</Card>

				<Message message={ message } style={ message ? 'Error' : '' } />
				<Loading loading={ isLoading } />

				{ !isLoading && report === null && message === '' &&
					<p className='text-muted'>Pick a term (or any dates) and click <b>Build report</b>.</p> }

				{ !isLoading && report !== null && <>
					<div className='d-flex justify-content-between align-items-baseline flex-wrap'>
						<p className='text-muted mb-2'>
							{ fmt_date(report.filter.start) }, { report.filter.start.slice(0, 4) } – { fmt_date(report.filter.end) }, { report.filter.end.slice(0, 4) }
							{ report.filter.idsections.length > 0 ? ` · ${report.filter.idsections.length} section(s)` : ' · all students' }
							{ p.active_users > 0
								? <>{ ' · compared with ' }{ fmt_date(report.compare.start) } – { fmt_date(report.compare.end) }, { report.compare.end.slice(0, 4) }</>
								: ' · no activity in the same dates last year to compare against' }
							{ report.filter.exclude.length > 0 ? ` · ${report.filter.exclude.length} username(s) excluded` : '' }
						</p>
						<div className='d-print-none'>
							<Button size='sm' variant='outline-secondary' onClick={ export_summary }>Summary CSV</Button>{ ' ' }
							<Button size='sm' variant='outline-secondary' onClick={ export_students }>Students CSV</Button>{ ' ' }
							<Button size='sm' variant='outline-secondary' onClick={ () => window.print() }>Print / PDF</Button>
						</div>
					</div>

					<Row className='g-2 mb-2'>
						<Col xs={6} md={3}><Stat label='Active students' value={ fmt_int(c.active_users) } now={ c.active_users } before={ p.active_users }
							note={ c.new_users < c.active_users ? `${fmt_int(c.new_users)} first-time users` : 'first term with data' } /></Col>
						<Col xs={6} md={3}><Stat label='Engaged reading hours' value={ fmt_hours(c.active_seconds) } now={ c.active_seconds } before={ p.active_seconds }
							note={ `median ${c.median_active_minutes.toFixed(0)} min per student` } /></Col>
						<Col xs={6} md={3}><Stat label='Practice answers' value={ fmt_int(c.answers) } now={ c.answers } before={ p.answers }
							note={ `${fmt_pct(c.accuracy)} correct` + (c.first_try_accuracy !== null ? ` · ${fmt_pct(c.first_try_accuracy)} first try` : '') } /></Col>
						<Col xs={6} md={3}><Stat label='Student-days of use' value={ fmt_int(c.user_days) } now={ c.user_days } before={ p.user_days }
							note={ `median ${c.median_active_days} active days per student` } /></Col>
					</Row>
					<Row className='g-2 mb-3'>
						<Col xs={6} md={3}><Stat label='Page visits' value={ fmt_int(c.views) } now={ c.views } before={ p.views } /></Col>
						<Col xs={6} md={3}><Stat label='Excel levels completed' value={ fmt_int(c.levels_completed) } now={ c.levels_completed } before={ p.levels_completed } /></Col>
						<Col xs={6} md={3}><Stat label='Live quiz joins' value={ fmt_int(c.live_joins) } now={ c.live_joins } before={ p.live_joins } /></Col>
						<Col xs={6} md={3}><Stat label='Enrolled students who used the site'
							value={ c.enrolled_students > 0 ? fmt_pct(c.enrolled_active / c.enrolled_students) : '—' }
							note={ c.enrolled_students > 0 ? `${fmt_int(c.enrolled_active)} of ${fmt_int(c.enrolled_students)} in reported sections` : 'no sections in this window' } /></Col>
					</Row>

					<Card className='mb-3'>
						<Card.Body>
							<Card.Title as='h5'>Insights</Card.Title>
							<ul className='mb-0'>
								{ insights.map((x, i) => (
									<li key={i} style={{ marginBottom: 4 }}>
										<Badge bg={ x.kind === 'good' ? 'success' : x.kind === 'watch' ? 'warning' : 'secondary' }
											text={ x.kind === 'watch' ? 'dark' : undefined } className='me-2' style={{ minWidth: 52 }}>
											{ x.kind === 'good' ? 'Up' : x.kind === 'watch' ? 'Watch' : 'Note' }
										</Badge>
										{ x.text }
									</li>
								))}
							</ul>
						</Card.Body>
					</Card>

					<h4>Activity over the term</h4>
					<Row className='g-3'>
						<Col md={6}><Card><Card.Body>
							<Card.Subtitle className='mb-2'>Active students per week</Card.Subtitle>
							<WeeklyChart weekly={ report.weekly } field='users' label='Active students' />
						</Card.Body></Card></Col>
						<Col md={6}><Card><Card.Body>
							<Card.Subtitle className='mb-2'>Engaged reading hours per week</Card.Subtitle>
							<WeeklyChart weekly={ report.weekly } field='secs' label='Engaged reading hours' />
						</Card.Body></Card></Col>
					</Row>
					<Row className='g-3 mt-1'>
						<Col lg={7}><Card><Card.Body>
							<Card.Subtitle className='mb-2'>When students work</Card.Subtitle>
							<Heatmap grid={ report.heatmap } />
						</Card.Body></Card></Col>
						<Col lg={5}><Card><Card.Body>
							<Card.Subtitle className='mb-2'>How many days each student was active{ p.active_users > 0 ? '' : ' (number of students)' }</Card.Subtitle>
							<EngagementChart now={ report.engagement } before={ p.active_users > 0 ? report.prior_engagement : null } />
						</Card.Body></Card></Col>
					</Row>

					<h4>Books and chapters</h4>
					<p className='text-muted' style={{ fontSize: '85%' }}>Click a book to see its chapters. Chapters listed in the book but never opened in this window are marked.</p>
					<Table size='sm' hover responsive>
						<thead><tr>
							<th>Book</th><th className='text-end'>Students</th><th style={{ width: '22%' }}>Reading hours</th>
							<th className='text-end'>Visits</th><th className='text-end'>Answers</th><th className='text-end'>First-try</th>
						</tr></thead>
						<tbody>
							{ report.courses.map((x: any) => {
								const chapter_max = Math.max(1, ...x.chapters.map((ch: any) => ch.secs));
								const open = openCourse === x.course;
								return (
									<React.Fragment key={ x.course }>
										<tr style={{ cursor: 'pointer' }} onClick={ () => setOpenCourse(open ? null : x.course) }>
											<td><b>{ open ? '▾' : '▸' } { x.title }</b></td>
											<td className='text-end'>{ fmt_int(x.users) }</td>
											<td><div className='d-flex align-items-center gap-2'><MiniBar value={ x.secs } max={ max_course_secs } />
												<span style={{ minWidth: 40 }}>{ fmt_hours(x.secs) }</span></div></td>
											<td className='text-end'>{ fmt_int(x.views) }</td>
											<td className='text-end'>{ fmt_int(x.answers) }</td>
											<td className='text-end'>{ fmt_pct(x.first_try_accuracy) }</td>
										</tr>
										{ open && x.chapters.map((ch: any) => (
											<tr key={ ch.folder } style={{ fontSize: '90%', color: ch.views === 0 && ch.answers === 0 ? '#999' : undefined }}>
												<td style={{ paddingLeft: 28 }}>
													{ ch.title }
													{ ch.week && <span className='text-muted'> · { ch.week }</span> }
													{ ch.in_catalog && ch.views === 0 && ch.answers === 0 && <Badge bg='light' text='dark' className='ms-2'>not opened</Badge> }
												</td>
												<td className='text-end'>{ fmt_int(ch.users) }</td>
												<td><div className='d-flex align-items-center gap-2'><MiniBar value={ ch.secs } max={ chapter_max } />
													<span style={{ minWidth: 40 }}>{ fmt_hours(ch.secs) }</span></div></td>
												<td className='text-end'>{ fmt_int(ch.views) }</td>
												<td className='text-end'>{ fmt_int(ch.answers) }</td>
												<td className='text-end'>{ fmt_pct(ch.first_try_accuracy) }</td>
											</tr>
										))}
									</React.Fragment>
								);
							})}
						</tbody>
					</Table>

					<h4>Practice</h4>
					<Row className='g-3'>
						<Col md={7}>
							<Table size='sm' responsive>
								<thead><tr><th>Where answers came from</th><th className='text-end'>Answers</th><th className='text-end'>Students</th>
									<th className='text-end'>Correct</th><th className='text-end'>First try</th></tr></thead>
								<tbody>
									{ report.practice.by_setting.map((s: any) => (
										<tr key={ s.setting }>
											<td>{ SETTING_LABELS[s.setting] ?? s.setting }</td>
											<td className='text-end'>{ fmt_int(s.answers) }</td>
											<td className='text-end'>{ fmt_int(s.users) }</td>
											<td className='text-end'>{ fmt_pct(s.accuracy) }</td>
											<td className='text-end'>{ fmt_pct(s.first_try_accuracy) }</td>
										</tr>
									))}
									{ report.practice.by_setting.length === 0 && <tr><td colSpan={5} className='text-muted'>No practice answers.</td></tr> }
								</tbody>
							</Table>
						</Col>
						<Col md={5}>
							<Table size='sm'>
								<tbody>
									{ report.practice.reviews.available === false &&
										<tr><td colSpan={2} className='text-muted'>Weekly reviews and chapter steps aren’t in this database yet (schema before sql29/30).</td></tr> }
									{ report.practice.reviews.available !== false && <>
									<tr><td>Weekly reviews generated</td><td className='text-end'>{ fmt_int(report.practice.reviews.reviews) }</td></tr>
									<tr><td>Students with a review</td><td className='text-end'>{ fmt_int(report.practice.reviews.users) }</td></tr>
									{ report.practice.reviews.marks.map((m: any) => (
										<tr key={ m.element }><td>Chapter “{ m.element }” steps completed</td>
											<td className='text-end'>{ fmt_int(m.completed) } <span className='text-muted'>({ fmt_int(m.users) } students)</span></td></tr>
									))}
									</> }
									<tr><td>Excel levels started</td><td className='text-end'>{ fmt_int(report.practice.levels.reduce((a: number, l: any) => a + l.started, 0)) }</td></tr>
									<tr><td>Excel levels completed</td><td className='text-end'>{ fmt_int(report.practice.levels.reduce((a: number, l: any) => a + l.completed, 0)) }</td></tr>
									<tr><td>Live quiz sessions run</td><td className='text-end'>{ fmt_int(report.live.length) }
										<span className='text-muted'> ({ fmt_int(report.live.reduce((a: number, s: any) => a + s.participants, 0)) } joins)</span></td></tr>
								</tbody>
							</Table>
						</Col>
					</Row>

					{ report.sections.length > 0 && <>
						<h4>Sections</h4>
						<Table size='sm' hover responsive>
							<thead><tr>
								<th>Section</th><th className='text-end'>Enrolled</th><th className='text-end'>Used site</th>
								<th className='text-end'>Never used</th><th className='text-end'>Reading hours</th>
								<th className='text-end'>Median days</th><th className='text-end'>Median min</th>
								<th className='text-end'>Answers</th><th className='text-end'>Correct</th><th className='text-end'>Excel levels</th><th className='text-end'>Last busy week</th>
							</tr></thead>
							<tbody>
								{ report.sections.map((s: any) => (
									<tr key={ s.idsection }>
										<td>{ s.code } <span className='text-muted'>{ s.title } · { s.term } { s.year }</span></td>
										<td className='text-end'>{ fmt_int(s.enrolled) }</td>
										<td className='text-end'>{ fmt_pct(s.active_rate) }</td>
										<td className='text-end'>{ fmt_int(s.never_active) }</td>
										<td className='text-end'>{ fmt_hours(s.secs) }</td>
										<td className='text-end'>{ s.median_active_days }</td>
										<td className='text-end'>{ s.median_active_minutes.toFixed(0) }</td>
										<td className='text-end'>{ fmt_int(s.answers) }</td>
										<td className='text-end'>{ fmt_pct(s.accuracy) }</td>
										<td className='text-end'>{ fmt_int(s.levels_completed) }</td>
										<td className='text-end'>{ s.active_end ? 'ends ' + fmt_date(s.active_end) : '' }</td>
									</tr>
								))}
							</tbody>
						</Table>
					</>}

					<div className='d-print-none'>
						<h4>Students</h4>
						<div className='d-flex flex-wrap gap-2 align-items-center mb-2'>
							<ButtonGroup size='sm'>
								{ ([
									['all', `All (${students.length})`],
									['top', 'Top 25'],
									['faded', `Faded (${students.filter(s => s.faded).length})`],
									['never', `Never active (${students.filter(s => s.never_active).length})`],
									['new', `New accounts (${students.filter(s => s.new_account).length})`],
								] as Array<[StudentFilter, string]>).map(([k, label]) => (
									<Button key={k} variant={ studentFilter === k ? 'secondary' : 'outline-secondary' }
										onClick={ () => setStudentFilter(k) }>{ label }</Button>
								))}
							</ButtonGroup>
							<Form.Control size='sm' style={{ maxWidth: 240 }} placeholder='Search name or username'
								value={ studentSearch } onChange={ e => setStudentSearch(e.target.value) } />
						</div>
						<p className='text-muted' style={{ fontSize: '85%' }}>
							Faded: active on 3+ days but nothing in the 3 weeks before their section’s last busy week (shown in the Sections table). Never active: enrolled in a reported section, no activity in this window.
						</p>
						<Table size='sm' hover responsive>
							<thead><tr>
								<th>Student</th><th>Sections</th><th className='text-end'>Active days</th><th className='text-end'>Reading min</th>
								<th className='text-end'>Visits</th><th className='text-end'>Answers</th><th className='text-end'>Correct</th>
								<th className='text-end'>Excel levels</th><th>First</th><th>Last</th>
							</tr></thead>
							<tbody>
								{ shown_students.map(s => (
									<tr key={ s.username }>
										<td>
											{ s.nickname ?? s.username }
											{ s.nickname && <div className='text-muted' style={{ fontSize: '80%' }}>{ s.username }</div> }
											{ s.faded && <Badge bg='warning' text='dark' className='ms-1'>faded</Badge> }
											{ s.never_active && <Badge bg='secondary' className='ms-1'>never active</Badge> }
											{ s.new_account && c.new_users < c.active_users && <Badge bg='info' text='dark' className='ms-1'>new</Badge> }
										</td>
										<td style={{ fontSize: '85%' }}>{ s.sections.join(', ') }</td>
										<td className='text-end'>{ s.active_days }</td>
										<td className='text-end'>{ fmt_int(s.secs / 60) }</td>
										<td className='text-end'>{ fmt_int(s.views) }</td>
										<td className='text-end'>{ fmt_int(s.answers) }</td>
										<td className='text-end'>{ fmt_pct(s.accuracy) }</td>
										<td className='text-end'>{ fmt_int(s.levels_completed) }</td>
										<td style={{ fontSize: '85%' }}>{ s.first_day ? fmt_date(s.first_day) : '' }</td>
										<td style={{ fontSize: '85%' }}>{ s.last_day ? fmt_date(s.last_day) : '' }</td>
									</tr>
								))}
							</tbody>
						</Table>
					</div>

					<Card className='mt-3 mb-5' style={{ fontSize: '85%' }}>
						<Card.Body className='text-muted'>
							<b>How these numbers are counted.</b> A student is <i>active</i> on a day if they signed in and did at least one thing:
							opened a chapter page, answered a practice or flashcard question, worked an Excel level, or joined a live quiz.
							<i> Engaged reading time</i> counts only time a chapter page was visible and in use (idle tabs are excluded), so it
							understates total study time; flashcard and Excel time is not separately timed. Days and hours are Eastern time.
							Site administrator, test and AI-agent accounts{ report.filter.include_staff ? '' : ', and anyone with a faculty role in a section,' } are
							excluded. “Last year” is the same calendar dates one year earlier. Visitors who read without signing in are not tracked.
						</Card.Body>
					</Card>
				</>}
			</Col></Row>
		</Container>
	);
}
