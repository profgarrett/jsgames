import React, { ReactElement, useEffect, useState } from 'react';

import { Container, Breadcrumb, Row, Col, Button, Navbar } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';

import LevelList from './LevelList';
import { Message, Loading } from '../components/Misc';

import { IfLevelSchema, IfLevels } from '../../shared/IfLevelSchema';


export default function LevelListContainer() {

	const [message, setMessage] = useState('Loading data from server')
	const [messageStyle, setMessageStyle] = useState('info');
	const [isLoadingLessons, setIsLoadingLessons] = useState(true);
	const [levels, setLevels] = useState<IfLevelSchema[]>([]);

	const params = useParams();
	const navigate = useNavigate();
	const code: string = params._code ? params._code : 'all';

	useEffect( () => {
		
		// Fetch lessons
		fetch('/api/levels/levels/byCode/'+code, {
				credentials: 'include'
			})
			.then( response => response.json() )
			.then( json => {
				const ifLevels = json.map( j => new IfLevelSchema(j) );
				setLevels(ifLevels);
				setMessage('');
				setMessageStyle('info');
				setIsLoadingLessons(false);
			})
			.catch( error => {
				setLevels([]);
				setMessage('Error: ' + error);
				setMessageStyle('danger');
				setIsLoadingLessons(false);
			});
	}, [code]);



	const insertLevel = (code: string) => {
		setIsLoadingLessons(true);

		fetch('/api/levels/new_level_by_code/'+code, {
				method: 'post',
				credentials: 'include',
				headers: {
					'Accept': 'application/json',
					'Content-Type': 'application/json'
				}
			})
			.then( response => response.json() )
			.then( json => {

				const newLevel = new IfLevelSchema(json);
				navigate('/ifgame/level/'+newLevel._id+'/play');

			}).catch( error => {
				console.log(error);
				setMessage( error);

			}).then( () => {
				setIsLoadingLessons(false);
			});
	};


	// Return start new lesson button 
	const _render_lesson_button = (code: string): ReactElement => {
		const uncompleted_lessons_count = levels.filter( l=> !l.completed ).length;
		const completed_lessons_count = levels.filter( l=> l.completed ).length;
		const lesson_label = completed_lessons_count > 0 ? 'Restart lesson' : 'Start lesson';
		
		// Don't post until data is loaded.
		if(uncompleted_lessons_count > 0) return <></>;

		return (<Button onClick={ () => insertLevel(code) }>{lesson_label}</Button>);
	}

	const _get_highest_grade = (levels: IfLevelSchema[]): number|null => {

		const completed = levels.filter( l=> l.completed );
		const grades: number[] = completed.map( l => l.get_test_score_as_percent() );
		if(grades.length == 0) return null;
		return grades.sort((a,b) => b-a )[0];
		/*
		let max = completed.reduce( (max: number, l: IfLevelSchema) => {
			let grade: number = l.get_test_score_as_percent();

			if(max === null) {
				return grade;
			} else if( grade>max ) {
				return grade;
			} else {
				return max;
			}
		}, null);
		*/
	}


	// Return the highest grade text
	const _render_highest_grade = (): ReactElement => {
		const highest_lesson = _get_highest_grade(levels);

		if( isLoadingLessons ) return <></>;

		// Not completed.
		if(highest_lesson === null) {
			return <div>You need to complete this lesson</div>;
		}

		return <div>Your highest grade is {highest_lesson}%.</div>;
	}


	// Return a link to continue anything in progress.
	const _render_complete_in_progress = ():  ReactElement => {
		const in_progress_lessons = levels.filter( l=>!l.completed);

		if(in_progress_lessons.length > 0) {
			return <div><Button 
							onClick={ () => { navigate( '/ifgame/level/'+in_progress_lessons[0]._id +'/play'); }}>Continue your current lesson</Button>
					</div>;
		}

		return <div/>;
	}


	const render = (): ReactElement => {
		const page_level = IfLevels.filter( level => level.code === code )[0];

		const p_style = { fontStyle: 'italic', marginBottom: '1rem'};
		const crumbs = (<Breadcrumb>
				<Breadcrumb.Item href={'/'}>Home</Breadcrumb.Item>
				<Breadcrumb.Item active>{ page_level.title } List</Breadcrumb.Item>
			</Breadcrumb>);

		const body_lesson = isLoadingLessons 
				? <div/>
				: <div>
					<h5 style={{marginTop:'2rem'}}>Lesson</h5>
					<p style={p_style} >{ page_level.description }</p>
					<LevelList levels={levels} />
					{ _render_lesson_button(code) }
				</div>;

		return (
			<Container fluid>
				<Row>
				<Col xs={12}>
					{ crumbs }
					<h5>{ page_level.title }</h5>
					<div>
						{ _render_highest_grade() }
					</div>
					<hr/>
					<Loading loading={ isLoadingLessons } />
					<Message message={ message} style={ messageStyle} />
					{ _render_complete_in_progress() }
					{ body_lesson }
				</Col>
			</Row>
			</Container>
		);		
	}
	return render();
}
