import React, { ReactElement, useEffect, useRef, useState } from 'react';
import { Button, ButtonGroup } from 'react-bootstrap';

import { IStudyQuestion, StudySetting } from '../../shared/studyPlan';
import { MarkElement } from '../../shared/studyMarks';

/*
	The question flow shared by chapter levels (StudySessionContainer.tsx)
	and reviews (StudyReviewContainer.tsx): one multiple-choice question at a
	time, feedback straight away, and a missed item asked again later until it
	is answered correctly once. Only the first try at each item counts toward
	the score.

	A right answer moves on by itself after a short pause (AUTO_ADVANCE_MS);
	a wrong one waits on its feedback until the student clicks Next.
*/

// How long "Correct." shows before the next question.
export const AUTO_ADVANCE_MS = 600;

export interface IQueued {
	question: IStudyQuestion;
	firstTry: boolean;
}

// What POST /api/study/answer says back. elementDone: this answer finished a level or a review element.
export interface IAnswerResult {
	correct: boolean;
	elementDone: { chapter: string; title: string; element: MarkElement; label: string } | null;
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

/*
	Send one answer. The server judges it again. Resolves to null when it could
	not be saved.
*/
export const postStudyAnswer = (
	question: IStudyQuestion, setting: StudySetting, response: string, firstTry: boolean, idreview?: number,
): Promise<IAnswerResult | null> =>
	fetch('/api/study/answer', {
		method: 'POST',
		credentials: 'include',
		keepalive: true,
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			item_id: question.item_id, setting, response, direction: question.direction, first_try: firstTry, idreview,
		}),
	})
		.then((r) => (r.ok ? r.json() : null))
		.catch(() => null);

export interface IQuestionQueue {
	queue: IQueued[];
	position: number;
	current: IQueued | null;
	selected: string | null;
	finished: boolean;
	firstTryCorrect: number;
	firstTryTotal: number;
	choose: (option: string) => void;
	next: () => void;
}

/*
	A queue of questions. A new `questions` array starts over. `onAnswer` is
	called once per answer, to send it.
*/
export function useQuestionQueue(
	questions: IStudyQuestion[] | null,
	onAnswer: (question: IStudyQuestion, option: string, firstTry: boolean) => void,
): IQuestionQueue {
	const [queue, setQueue] = useState<IQueued[]>([]);
	const [position, setPosition] = useState(0);
	const [selected, setSelected] = useState<string | null>(null);
	const [firstTryCorrect, setFirstTryCorrect] = useState(0);
	const [firstTryTotal, setFirstTryTotal] = useState(0);
	// The pending move after a right answer; cleared if the student moves on first.
	const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	const cancelAdvance = (): void => {
		if (advanceTimer.current !== null) clearTimeout(advanceTimer.current);
		advanceTimer.current = null;
	};

	useEffect(() => {
		cancelAdvance();
		setQueue((questions ?? []).map((question) => ({ question, firstTry: true })));
		setPosition(0);
		setSelected(null);
		setFirstTryCorrect(0);
		setFirstTryTotal(0);
	}, [questions]);

	useEffect(() => cancelAdvance, []);

	const current = position < queue.length ? queue[position] : null;

	const choose = (option: string): void => {
		if (!current || selected !== null) return;
		setSelected(option);
		const correct = option === current.question.answer;
		if (current.firstTry) {
			setFirstTryTotal((n) => n + 1);
			if (correct) setFirstTryCorrect((n) => n + 1);
		}
		if (!correct) setQueue((items) => requeueMissed(items, position, current.question));
		onAnswer(current.question, option, current.firstTry);
		if (correct) {
			cancelAdvance();
			advanceTimer.current = setTimeout(next, AUTO_ADVANCE_MS);
		}
	};

	const next = (): void => {
		cancelAdvance();
		setPosition((p) => p + 1);
		setSelected(null);
	};

	return {
		queue, position, current, selected, finished: queue.length > 0 && position >= queue.length,
		firstTryCorrect, firstTryTotal, choose, next,
	};
}

interface IQuestionCardProps {
	state: IQuestionQueue;
	// Shown above the prompt, e.g. "From: ERP Systems and Business Processes · Definitions".
	from?: string;
	// Added to the progress line, e.g. " · chapter 2 of 4".
	progressNote?: string;
	// Buttons before Next (back to the dashboard, the chapter...).
	controls?: ReactElement | null;
}

export function QuestionCard({ state, from, progressNote, controls }: IQuestionCardProps): ReactElement | null {
	const { current, selected, queue, position } = state;
	if (!current) return null;
	const q = current.question;
	const answered = selected !== null;
	const gotItRight = answered && selected === q.answer;

	const optionClass = (option: string): string => {
		if (!answered) return 'quiz-option';
		if (option === q.answer) return 'quiz-option is-correct';
		if (option === selected) return 'quiz-option is-wrong';
		return 'quiz-option is-muted';
	};

	const handleKey = (event: React.KeyboardEvent): void => {
		if (answered && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			state.next();
			return;
		}
		const digit = Number(event.key);
		if (!answered && Number.isInteger(digit) && digit >= 1 && digit <= q.options.length) {
			event.preventDefault();
			state.choose(q.options[digit - 1]);
		}
	};

	const label = promptLabel(q);

	return (
		<div className='quiz' onKeyDown={handleKey}>
			<div className='quiz-progress'>
				Question { position + 1 } of { queue.length }{ progressNote ?? '' }
				<span className='quiz-score'>First try: { state.firstTryCorrect } / { state.firstTryTotal }</span>
			</div>

			<div className='quiz-card'>
				{ from ? <div className='small fw-bold' style={{ marginBottom: 4 }}>{ from }</div> : null }
				{ label ? <div className='small text-muted'>{ label }</div> : null }
				{ current.firstTry ? null : <div className='small text-muted'>Again, from earlier in this session</div> }
				<p className='quiz-prompt'>{ q.prompt }</p>

				<ul className='quiz-options'>
					{ q.options.map((option, i) => (
						<li key={option}>
							<button type='button' className={optionClass(option)} onClick={() => state.choose(option)} disabled={answered}>
								<span className='quiz-option-marker'>{ i + 1 }</span>
								<span className='quiz-option-text'>{ option }</span>
							</button>
						</li>
					)) }
				</ul>

				{ answered ? (
					<div className={`quiz-feedback${gotItRight ? ' is-correct' : ' is-wrong'}`} role='status'>
						{ gotItRight ? 'Correct.' : `Not quite. The correct answer is: ${q.answer.replace(/[.!?]$/, '')}. It will come back later in this session.` }
					</div>
				) : (
					<div className='quiz-hint'>Select an answer.</div>
				) }
			</div>

			<ButtonGroup className='quiz-controls'>
				{ controls }
				<Button variant='outline-primary' onClick={state.next} disabled={!answered}>
					{ position === queue.length - 1 ? 'See results' : 'Next →' }
				</Button>
			</ButtonGroup>
		</div>
	);
}
