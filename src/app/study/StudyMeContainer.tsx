import React, { ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumb, Col, Container, Row } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import StudyDashboard from './StudyDashboard';

/*
	The signed-in student's full study dashboard for one course: every
	chapter's marks, weak spots and exam readiness (StudyDashboard.tsx).

	Each book's front page (pages/BookHome.tsx) now carries the day-to-day
	view -- one status per chapter and the Review button -- and links here,
	with ?course=, for the rest. It used to sit on the home page.
*/
export default function StudyMeContainer(): ReactElement {
	const [params] = useSearchParams();
	const course = params.get('course') ?? undefined;

	return (
		<Container fluid>
			<Row><Col>
				<ForceLogin />
				<Breadcrumb>
					<Breadcrumb.Item linkAs={Link} linkProps={{ to: '/' }}>Library</Breadcrumb.Item>
					{ course ? (
						<Breadcrumb.Item linkAs={Link} linkProps={{ to: `/pages/${course}/index` }}>Book</Breadcrumb.Item>
					) : null }
					<Breadcrumb.Item active>Study dashboard</Breadcrumb.Item>
				</Breadcrumb>
				<StudyDashboard course={course} />
			</Col></Row>
		</Container>
	);
}
