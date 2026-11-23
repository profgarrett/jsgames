import React, { ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, ButtonGroup, Col, Container, Row } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import { getJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { IStudyQuestion, StudySessionKind } from '../../shared/studyPlan';
import { formatRatio, chapterUrl } from './studyFormat';
import '../pages/pageview_toc_style.css'; // .quiz styles, shared with the chapter quiz

/*
	One study session: a chapter level (definitions or multiple choice), the
	daily review, Old term review or New term refreshing.

	Questions come one at a time, multiple choice, with feedback straight away.
	A missed item comes back later in the same session until it is answered
	correctly once; only the first try at each item counts toward the score.
	Long sessions arrive in sets, and the student can stop between sets.
	Every answer is sent to POST /api/study/answer, which judges it again and
	moves the item along the student's review schedule.
*/

interface ISessionResponse {
	course: string;
	courseTitle: string;
	kind: StudySessionKind;
	label: string;
	chapter: { folder: string; title: string; slug: string } | null;
	questions: IStudyQuestion[];
	total: number;
	remaining: number;
	practiceAll: boolean;
}

interface IQueued {
	question: IStudyQuestion;
	firstTry: boolean;
}

const shuffle = <T,>(items: T[]): T[] => {
	const copy = items.slice();
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
};

export const promptLabel = (q: IStudyQuestion): string => {
	if (q.kind === 'question') return '';
	return q.direction === 'definition' ? 'Which definition matches this term?' : 'Which term matches this definition?';
};

/*
	After a miss, ask the item again later in the session: a few questions on
	(or at the end of a short queue), with its options reshuffled.
	Exported for unit testing.
*/
export const requeueMissed = (queue: IQueued[], position: number, question: IStudyQuestion, gap = 3): IQueued[] => {
	const again: IQueued = { question: { ...question, options: shuffle(question.options) }, firstTry: false };
	const at = Math.min(queue.length, position + 1 + gap);
	return [...queue.slice(0, at), again, ...queue.slice(at)];
};

export default function StudySessionContainer(): ReactElement {
	const [params] = useSearchParams();
	const course = params.get('course') ?? '';
	const kind = (params.get('kind') ?? '') as StudySessionKind;
	const chapter = params.get('chapter') ?? '';

	const [session, setSession] = useState<ISessionResponse | null>(null);
	const [queue, setQueue] = useState<IQueued[]>([]);
	const [position, setPosition] = useState(0);
	const [selected, setSelected] = useState<string | null>(null);
	const [firstTryCorrect, setFirstTryCorrect] = useState(0);
	const [firstTryTotal, setFirstTryTotal] = useState(0);
	const [setsDone, setSetsDone] = useState(0);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');
	const [unsaved, setUnsaved] = useState(0);
	// Answers still on their way to the server. The next set waits for them,
	// so it never repeats an item that was just answered.
	const pending = useRef<Promise<unknown>[]>([]);

	const loadSet = useCallback((): void => {
		setIsLoading(true);
		const query = new URLSearchParams({ course, kind });
		if (chapter) query.set('chapter', chapter);
		getJson<ISessionResponse>(`/api/study/session?${query.toString()}`, { action: 'load your study session' })
			.then((json) => {
				setSession(json);
				setQueue(json.questions.map((question) => ({ question, firstTry: true })));
				setPosition(0);
				setSelected(null);
				setFirstTryCorrect(0);
				setFirstTryTotal(0);
				setMessage('');
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	}, [course, kind, chapter]);

	useEffect(() => { loadSet(); }, [loadSet]);

	const backToDashboard = <Link to='/'><Button variant='outline-secondary'>Back to dashboard</Button></Link>;
	const backToChapter = session?.chapter
		? <Link to={chapterUrl(session.chapter.slug)}><Button variant='outline-secondary'>Back to the chapter</Button></Link>
		: null;

	const title = session
		? [session.chapter?.title, session.label].filter(Boolean).join(': ')
		: 'Study session';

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
				<p>Nothing is waiting here right now.</p>
				<ButtonGroup className='quiz-controls'>{ backToDashboard }{ backToChapter }</ButtonGroup>
			</div>,
		);
	}

	const finished = position >= queue.length;

	if (finished) {
		const more = session.remaining;
		return frame(
			<div className='quiz'>
				<div className='quiz-results'>
					<h3 className='quiz-results-title'>{ more > 0 ? 'Set complete' : 'Session complete' }</h3>
					<p className='quiz-results-score'>
						First try: { firstTryCorrect } of { firstTryTotal } ({ formatRatio(firstTryCorrect, firstTryTotal) })
					</p>
					{ session.practiceAll ? <p className='small text-muted'>You had already completed this level, so this was extra practice.</p> : null }
					{ more > 0 ? <p className='small text-muted'>{ more } more waiting. You can keep going or stop here.</p> : null }
					<ButtonGroup className='quiz-controls'>
						{ more > 0 ? (
							<Button variant='primary' onClick={() => {
								setSetsDone(setsDone + 1);
								setIsLoading(true);
								const waiting = pending.current;
								pending.current = [];
								void Promise.allSettled(waiting).then(loadSet);
							}}>Next set</Button>
						) : null }
						{ backToDashboard }
						{ backToChapter }
					</ButtonGroup>
				</div>
			</div>,
		);
	}

	const current = queue[position];
	const q = current.question;
	const answered = selected !== null;
	const gotItRight = answered && selected === q.answer;

	const choose = (option: string): void => {
		if (answered) return;
		setSelected(option);
		const correct = option === q.answer;

		if (current.firstTry) {
			setFirstTryTotal((n) => n + 1);
			if (correct) setFirstTryCorrect((n) => n + 1);
		}
		if (!correct) setQueue((items) => requeueMissed(items, position, q));

		const saving = fetch('/api/study/answer', {
			method: 'POST',
			credentials: 'include',
			keepalive: true,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				item_id: q.item_id, setting: session.kind, response: option, direction: q.direction, first_try: current.firstTry,
			}),
		})
			.then((r) => { if (!r.ok) setUnsaved((n) => n + 1); })
			.catch(() => setUnsaved((n) => n + 1));
		pending.current.push(saving);
	};

	const next = (): void => {
		setPosition(position + 1);
		setSelected(null);
	};

	const optionClass = (option: string): string => {
		if (!answered) return 'quiz-option';
		if (option === q.answer) return 'quiz-option is-correct';
		if (option === selected) return 'quiz-option is-wrong';
		return 'quiz-option is-muted';
	};

	const handleKey = (event: React.KeyboardEvent): void => {
		if (answered && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			next();
			return;
		}
		const digit = Number(event.key);
		if (!answered && Number.isInteger(digit) && digit >= 1 && digit <= q.options.length) {
			event.preventDefault();
			choose(q.options[digit - 1]);
		}
	};

	const label = promptLabel(q);
	const setNote = session.remaining > 0 || setsDone > 0 ? ` · set ${setsDone + 1}` : '';

	return frame(
		<div className='quiz' onKeyDown={handleKey}>
			<div className='quiz-progress'>
				Question { position + 1 } of { queue.length }{ setNote }
				<span className='quiz-score'>First try: { firstTryCorrect } / { firstTryTotal }</span>
			</div>

			<div className='quiz-card'>
				{ label ? <div className='small text-muted'>{ label }</div> : null }
				{ current.firstTry ? null : <div className='small text-muted'>Again, from earlier in this session</div> }
				<p className='quiz-prompt'>{ q.prompt }</p>

				<ul className='quiz-options'>
					{ q.options.map((option, i) => (
						<li key={option}>
							<button type='button' className={optionClass(option)} onClick={() => choose(option)} disabled={answered}>
								<span className='quiz-option-marker'>{ i + 1 }</span>
								<span className='quiz-option-text'>{ option }</span>
							</button>
						</li>
					)) }
				</ul>

				{ answered ? (
					<div className={`quiz-feedback${gotItRight ? ' is-correct' : ' is-wrong'}`} role='status'>
						{ gotItRight ? 'Correct.' : `Not quite. The correct answer is: ${q.answer}. It will come back later in this session.` }
					</div>
				) : (
					<div className='quiz-hint'>Select an answer.</div>
				) }
			</div>

			<ButtonGroup className='quiz-controls'>
				{ backToDashboard }
				<Button variant='outline-primary' onClick={next} disabled={!answered}>
					{ position === queue.length - 1 ? 'See results' : 'Next →' }
				</Button>
			</ButtonGroup>
		</div>,
	);
}
