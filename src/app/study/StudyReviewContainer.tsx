import React, { ReactElement, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, ButtonGroup, Col, Container, Form, Row, Table } from 'react-bootstrap';

import ForceLogin from '../components/ForceLogin';
import { getJson, postJson } from '../components/Api';
import { Message, Loading } from '../components/Misc';
import { IReviewOption, IStudyQuestion } from '../../shared/studyPlan';
import { ELEMENT_LABELS, MarkElement, ReviewMark, elementKey } from '../../shared/studyMarks';
import { formatRatio, formatShortDate } from './studyFormat';
import MarkIcon from './MarkIcon';
import { IAnswerResult, QuestionCard, postStudyAnswer, useQuestionQueue } from './StudyQuestions';
import '../pages/pageview_toc_style.css'; // .quiz styles, shared with the chapter quiz

/*
	The one review. Step 1: pick which light-green and red chapter elements to
	review (all, or some). Step 2: questions, one element at a time -- 5 at
	random from a light-green element, 10 from a red one, plus every item
	missed last time -- each labeled with its chapter. Answering all of an
	element's items correctly turns it green again (the server decides; see
	advance_review in src/server/studyStore.ts).
*/

interface IOptionsResponse {
	course: string;
	courseTitle: string;
	options: IReviewOption[];
}

interface IReviewGroup {
	chapter: string;
	title: string;
	slug: string;
	element: MarkElement;
	label: string;
	mark: ReviewMark;
	missed: number;
	questions: IStudyQuestion[];
}

interface IReviewResponse {
	idreview: number;
	course: string;
	courseTitle: string;
	groups: IReviewGroup[];
}

const MARK_TEXT: Record<ReviewMark, string> = { light: 'Review', red: 'Review overdue' };

export default function StudyReviewContainer(): ReactElement {
	const [params] = useSearchParams();
	const course = params.get('course') ?? '';

	const [options, setOptions] = useState<IOptionsResponse | null>(null);
	const [chosen, setChosen] = useState<Set<string>>(new Set());
	const [review, setReview] = useState<IReviewResponse | null>(null);
	const [groupIndex, setGroupIndex] = useState(0);
	const [isLoading, setIsLoading] = useState(true);
	const [message, setMessage] = useState('');
	const [unsaved, setUnsaved] = useState(0);
	// Elements this review turned green, by elementKey.
	const [greened, setGreened] = useState<Set<string>>(new Set());
	// The element (group index) whose answers have all been saved.
	const [savedGroup, setSavedGroup] = useState(-1);
	const pending = useRef<Promise<IAnswerResult | null>[]>([]);

	useEffect(() => {
		getJson<IOptionsResponse>(`/api/study/review/options?${new URLSearchParams({ course }).toString()}`, { action: 'load what needs review' })
			.then((json) => {
				setOptions(json);
				setChosen(new Set(json.options.map((o) => elementKey(o.folder, o.element))));
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	}, [course]);

	const group = review ? review.groups[groupIndex] ?? null : null;

	const state = useQuestionQueue(group ? group.questions : null, (question, option, firstTry) => {
		if (!review) return;
		const saving = postStudyAnswer(question, 'review', option, firstTry, review.idreview).then((result) => {
			if (result === null) setUnsaved((n) => n + 1);
			else if (result.elementDone) {
				const key = elementKey(result.elementDone.chapter, result.elementDone.element);
				setGreened((done) => new Set(done).add(key));
			}
			return result;
		});
		pending.current.push(saving);
	});

	// When an element's questions are done, wait for its answers to be saved before saying how it went.
	useEffect(() => {
		if (!state.finished) return;
		const waiting = pending.current;
		pending.current = [];
		void Promise.allSettled(waiting).then(() => setSavedGroup(groupIndex));
	}, [state.finished, groupIndex]);

	const start = (): void => {
		if (!options) return;
		setIsLoading(true);
		const elements = options.options
			.filter((o) => chosen.has(elementKey(o.folder, o.element)))
			.map((o) => ({ chapter: o.folder, element: o.element }));
		postJson<IReviewResponse>('/api/study/review', { course, elements }, { action: 'start the review' })
			.then((json) => {
				setReview(json);
				setGroupIndex(0);
				setGreened(new Set());
				setMessage('');
				setIsLoading(false);
			})
			.catch((e) => {
				setMessage(e.message);
				setIsLoading(false);
			});
	};

	const backToDashboard = <Link to='/'><Button variant='outline-secondary'>Back to dashboard</Button></Link>;

	const frame = (body: ReactElement | null): ReactElement => (
		<Container>
			<Row><Col style={{ maxWidth: 820 }}>
				<ForceLogin />
				<div className='h4' style={{ marginTop: 20 }}>Review</div>
				{ options ? <div className='text-muted small' style={{ marginBottom: 15 }}>{ options.courseTitle }</div> : null }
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

	if (isLoading || !options) return frame(null);

	// Step 1: what to review.
	if (!review) {
		if (options.options.length === 0) {
			return frame(
				<div>
					<p>Nothing needs a review right now. Chapters come up for review a week after you finish them.</p>
					{ backToDashboard }
				</div>,
			);
		}

		const allChosen = chosen.size === options.options.length;
		const toggle = (key: string): void => {
			const next = new Set(chosen);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			setChosen(next);
		};
		const total = options.options
			.filter((o) => chosen.has(elementKey(o.folder, o.element)))
			.reduce((n, o) => n + o.items, 0);

		let lastModule = '';
		return frame(
			<div>
				<p className='small text-muted'>
					Review: 5 questions at random. Review overdue: 10. Anything you missed last time comes back too.
					Finishing all of a chapter&apos;s questions marks it done again.
				</p>
				<Form.Check type='checkbox' id='review-all' label='Select all' checked={allChosen}
					onChange={() => setChosen(allChosen ? new Set() : new Set(options.options.map((o) => elementKey(o.folder, o.element))))} />
				<Table size='sm' style={{ marginTop: 10 }}>
					<tbody>
						{ options.options.map((o) => {
							const key = elementKey(o.folder, o.element);
							const header = o.module && o.module !== lastModule
								? <tr key={`m-${o.module}`}><td colSpan={3} className='fw-bold' style={{ paddingTop: 12 }}>{ o.module }</td></tr>
								: null;
							lastModule = o.module;
							return (
								<React.Fragment key={key}>
									{ header }
									<tr>
										<td style={{ width: 30 }}>
											<Form.Check type='checkbox' id={`review-${key}`} checked={chosen.has(key)} onChange={() => toggle(key)}
												aria-label={`${o.title}: ${ELEMENT_LABELS[o.element]}`} />
										</td>
										<td>
											<label htmlFor={`review-${key}`} style={{ marginBottom: 0 }}>
												{ o.title }: { ELEMENT_LABELS[o.element] }
											</label>
											<div className='small text-muted'>Done { formatShortDate(o.completedDay) }</div>
										</td>
										<td style={{ whiteSpace: 'nowrap' }}>
											<MarkIcon mark={o.mark} />{ MARK_TEXT[o.mark] }
											<div className='small text-muted'>
												{ o.items } question{ o.items === 1 ? '' : 's' }{ o.missed > 0 ? `, ${o.missed} missed last time` : '' }
											</div>
										</td>
									</tr>
								</React.Fragment>
							);
						}) }
					</tbody>
				</Table>
				<ButtonGroup className='quiz-controls'>
					{ backToDashboard }
					<Button variant='primary' onClick={start} disabled={chosen.size === 0}>
						Next{ total > 0 ? ` (${total} questions)` : '' }
					</Button>
				</ButtonGroup>
			</div>,
		);
	}

	// All elements done.
	if (!group) {
		const finished = review.groups.filter((g) => greened.has(elementKey(g.chapter, g.element)));
		return frame(
			<div className='quiz'>
				<div className='quiz-results'>
					<h3 className='quiz-results-title'>Review complete</h3>
					{ finished.length > 0 ? (
						<Alert variant='success'>
							Good job! Done again:
							<ul style={{ marginBottom: 0, display: 'inline-block', textAlign: 'left' }}>
								{ finished.map((g) => <li key={elementKey(g.chapter, g.element)}>{ g.title }: { g.label }</li>) }
							</ul>
						</Alert>
					) : null }
					<ButtonGroup className='quiz-controls'>{ backToDashboard }</ButtonGroup>
				</div>
			</div>,
		);
	}

	const groupNote = review.groups.length > 1 ? ` · chapter ${groupIndex + 1} of ${review.groups.length}` : '';
	const isLast = groupIndex === review.groups.length - 1;

	// One element finished: say so, then on to the next.
	if (state.finished) {
		const green = greened.has(elementKey(group.chapter, group.element));
		const saved = savedGroup === groupIndex;
		return frame(
			<div className='quiz'>
				<div className='quiz-results'>
					<h3 className='quiz-results-title'>{ group.title }: { group.label }</h3>
					{ !saved ? <p className='small text-muted'>Saving your answers…</p> : green ? (
						<Alert variant='success'>Good job! { group.title }: { group.label } is done again.</Alert>
					) : (
						<p className='small text-muted'>Some answers were not saved, so this chapter is not marked done yet. You can review it again.</p>
					) }
					<p className='quiz-results-score'>
						First try: { state.firstTryCorrect } of { state.firstTryTotal } ({ formatRatio(state.firstTryCorrect, state.firstTryTotal) })
					</p>
					<ButtonGroup className='quiz-controls'>
						{ backToDashboard }
						<Button variant='primary' disabled={!saved} onClick={() => setGroupIndex(groupIndex + 1)}>
							{ isLast ? 'Finish' : `Next: ${review.groups[groupIndex + 1].title}` }
						</Button>
					</ButtonGroup>
				</div>
			</div>,
		);
	}

	return frame(
		<QuestionCard
			state={state}
			from={`From: ${group.title} · ${group.label}`}
			progressNote={groupNote}
			controls={backToDashboard}
		/>,
	);
}
