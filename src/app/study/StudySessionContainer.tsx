import React, { ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, ButtonGroup, Col, Container, Row } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import { getJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { IStudyQuestion, StudySessionKind } from '../../shared/studyPlan';
import { Mark, MarkElement } from '../../shared/studyMarks';
import { formatRatio, chapterUrl } from './studyFormat';
import { IAnswerResult, QuestionCard, postStudyAnswer, useQuestionQueue } from './StudyQuestions';
import '../pages/pageview_toc_style.css'; // .quiz styles, shared with the chapter quiz

/*
	One chapter level (definitions or multiple choice), all in one go: every
	item the current pass still needs, or the whole level again when it is
	already finished. Answering every item correctly finishes the level and
	turns its mark green (see src/shared/studyMarks.ts).

	Every answer is sent to POST /api/study/answer, which judges it again and
	says when the level is finished.
*/

// Kept for older imports; the shared question flow lives in StudyQuestions.tsx.
export { promptLabel, requeueMissed } from './StudyQuestions';

interface ISessionResponse {
	course: string;
	courseTitle: string;
	kind: StudySessionKind;
	label: string;
	chapter: { folder: string; title: string; slug: string };
	element: MarkElement;
	mark: Mark;
	questions: IStudyQuestion[];
	total: number;
	// Items already done in the current pass.
	done: number;
	practiceAll: boolean;
}

export default function StudySessionContainer(): ReactElement {
	const [params] = useSearchParams();
	const course = params.get('course') ?? '';
	const kind = (params.get('kind') ?? '') as StudySessionKind;
	const chapter = params.get('chapter') ?? '';

	const [session, setSession] = useState<ISessionResponse | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');
	const [unsaved, setUnsaved] = useState(0);
	const [doneMessage, setDoneMessage] = useState('');
	// Answers still on their way to the server; the results screen waits for them.
	const pending = useRef<Promise<IAnswerResult | null>[]>([]);
	const [saved, setSaved] = useState(false);

	const load = useCallback((): void => {
		setIsLoading(true);
		const query = new URLSearchParams({ course, kind, chapter });
		getJson<ISessionResponse>(`/api/study/session?${query.toString()}`, { action: 'load your study session' })
			.then((json) => {
				setSession(json);
				setDoneMessage('');
				setSaved(false);
				setMessage('');
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	}, [course, kind, chapter]);

	useEffect(() => { load(); }, [load]);

	const state = useQuestionQueue(session ? session.questions : null, (question, option, firstTry) => {
		const saving = postStudyAnswer(question, kind, option, firstTry).then((result) => {
			if (result === null) setUnsaved((n) => n + 1);
			else if (result.elementDone) setDoneMessage(`Good job! ${result.elementDone.title}: ${result.elementDone.label} is done.`);
			return result;
		});
		pending.current.push(saving);
	});

	// At the end, wait for every answer to be saved before saying how it went.
	useEffect(() => {
		if (!state.finished) return;
		const waiting = pending.current;
		pending.current = [];
		void Promise.allSettled(waiting).then(() => setSaved(true));
	}, [state.finished]);

	const backToDashboard = <Link to='/'><Button variant='outline-secondary'>Back to dashboard</Button></Link>;
	const backToChapter = session
		? <Link to={chapterUrl(session.chapter.slug)}><Button variant='outline-secondary'>Back to the chapter</Button></Link>
		: null;

	const title = session ? `${session.chapter.title}: ${session.label}` : 'Study session';

	const frame = (body: ReactElement | null): ReactElement => (
		<Container>
			<Row><Col style={{ maxWidth: 820 }}>
				<ForceLogin />
				<div className='h4' style={{ marginTop: 20 }}>{ title }</div>
				{ session ? <div className='text-muted small' style={{ marginBottom: 15 }}>{ session.courseTitle }</div> : null }
				<Message message={message} style='danger' />
				<Loading loading={isLoading} />
				{ unsaved > 0 ? (
					<div className='small text-warning' role='status'>
						{ unsaved } answer{ unsaved === 1 ? '' : 's' } could not be saved. Check your connection.
					</div>
				) : null }
				{ body }
			</Col></Row>
		</Container>
	);

	if (isLoading || !session) return frame(null);

	if (session.questions.length === 0) {
		return frame(
			<div className='quiz'>
				<p>This chapter has nothing to ask here.</p>
				<ButtonGroup className='quiz-controls'>{ backToDashboard }{ backToChapter }</ButtonGroup>
			</div>,
		);
	}

	if (state.finished) {
		return frame(
			<div className='quiz'>
				<div className='quiz-results'>
					<h3 className='quiz-results-title'>Level complete</h3>
					{ !saved ? <p className='small text-muted'>Saving your answers…</p> : doneMessage ? (
						<Alert variant='success'>{ doneMessage }</Alert>
					) : (
						<p className='small text-muted'>Some answers were not saved, so the level may not show as done yet. Try it again.</p>
					) }
					<p className='quiz-results-score'>
						First try: { state.firstTryCorrect } of { state.firstTryTotal } ({ formatRatio(state.firstTryCorrect, state.firstTryTotal) })
					</p>
					<ButtonGroup className='quiz-controls'>{ backToDashboard }{ backToChapter }</ButtonGroup>
				</div>
			</div>,
		);
	}

	const intro = state.position === 0 && state.selected === null ? (
		<p className='small text-muted'>
			{ session.practiceAll
				? 'You have already finished this level. Going through all of it again marks it done as of today.'
				: session.done > 0
					? `${session.done} of ${session.total} already done. Answer the rest correctly to finish the level.`
					: `Answer all ${session.total} correctly to finish the level. Missed ones come back later in the session.` }
		</p>
	) : null;

	return frame(
		<>
			{ intro }
			<QuestionCard state={state} controls={backToDashboard} />
		</>,
	);
}
