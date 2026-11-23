import React, { ReactElement } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Breadcrumb, Col, Container, Row } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import StudyDashboard from './StudyDashboard';

/*
	Instructor drill-down: the same dashboard the student sees, for one
	student. The server only allows this for the site admin and for faculty of
	a section the student is in (see can_view_student in app_study.ts).
*/
export default function StudyStudentContainer(): ReactElement {
	const { _iduser } = useParams();
	const [params] = useSearchParams();
	const iduser = Number(_iduser);

	return (
		<Container fluid>
			<Row><Col>
				<ForceLogin />
				<Breadcrumb>
					<Breadcrumb.Item linkAs={Link} linkProps={{ to: '/' }}>Home</Breadcrumb.Item>
					<Breadcrumb.Item linkAs={Link} linkProps={{ to: '/study/class' }}>Study progress</Breadcrumb.Item>
					<Breadcrumb.Item active>Student</Breadcrumb.Item>
				</Breadcrumb>
				{ Number.isInteger(iduser)
					? <StudyDashboard iduser={iduser} course={params.get('course') ?? undefined} />
					: <p>Unknown student.</p> }
			</Col></Row>
		</Container>
	);
}
