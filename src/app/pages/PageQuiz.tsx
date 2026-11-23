import React, { ReactElement, useEffect, useState } from 'react';
import { Button, ButtonGroup } from 'react-bootstrap';

import { getUserFromBrowser } from './../components/Authentication';

import { extractQuizQuestions, IQuizQuestion } from '../../shared/courseContent';

// The parser lives in src/shared so the server's study index reads questions
// exactly the way this quiz does. Re-exported so existing imports keep working.
export { extractQuizQuestions };
export type { IQuizQuestion };

export interface IQuizOption {
	text: string;
	isCorrect: boolean;
}

export interface IShuffledQuestion {
	prompt: string;
	options: IQuizOption[];
	page?: string;
	// The question's study code, when it has one (see src/shared/courseContent.ts).
	code?: string;
}


/*
	Remove the "## Practice Questions" section from a markdown string so the
	reading view does not display the questions -- and, more importantly, their
	answers -- outside of quiz mode. Uses the same section boundary as
	extractQuizQuestions: everything from the heading up to (but not including)
	the next level-1 or level-2 heading.
*/
export const removeQuizSection = (markdown: string): string => {
	if (!markdown) return markdown;

	const lines = markdown.split(/\r?\n/);
	const kept: string[] = [];
	let inSection = false;

	for (const line of lines) {
		const heading = line.match(/^(#{1,6})\s+(.+?)\s*$/);

		if (heading) {
			const level = heading[1].length;
			const text = heading[2].trim().toLowerCase();

			if (!inSection && level === 2 && text === 'practice questions') {
				inSection = true;
				continue;
			}
			if (inSection && level <= 2) inSection = false;
		}

		if (!inSection) kept.push(line);
	}

	// Collapse the run of blank lines left behind where the section was.
	return kept.join('\n').replace(/\n{3,}/g, '\n\n').replace(/\s+$/, '\n');
};

/* Fisher-Yates shuffle. Returns a new array; the input is not modified. */
export const shuffle = <T,>(items: T[]): T[] => {
	const copy = items.slice();
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
};

/* Randomize the question order, and the answer order within each question. */
export const buildQuiz = (questions: IQuizQuestion[]): IShuffledQuestion[] =>
	shuffle(questions).map((question) => ({
		prompt: question.prompt,
		page: question.page,
		code: question.code,
		options: shuffle(
			question.answers.map((text, index) => ({ text, isCorrect: index === 0 })),
		),
	}));

/*
	Report a submitted answer to the study answer log (src/server/app_study.ts),
	one row per submission, so a retake logs again. The quiz is free practice
	(setting 'practice'); the server judges the answer itself and moves the
	question along the student's review schedule.

	Deliberately fire-and-forget: the promise is never awaited and every failure
	is swallowed, so logging can never delay or break the student's quiz. Skipped
	for logged-out visitors (the API requires a session) and for a question
	with no study code, which the study system cannot track.
	Exported for unit testing.
*/
export const logQuizAnswer = (entry: {
	code?: string;
	answer: string;
}): void => {
	try {
		if (!entry.code) return;
		if (getUserFromBrowser().username === '') return;

		fetch('/api/study/answer', {
			method: 'POST',
			credentials: 'include',
			keepalive: true,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ item_id: entry.code, setting: 'practice', response: entry.answer, first_try: true }),
		}).catch(() => {});
	} catch {
		// Never let tracking surface an error into the UI.
	}
};

interface IPageQuizProps {
	// The already-selected questions to quiz on, pooled from however many
	// pages the student picked (see PagePractice.tsx's practice-questions
	// checklist, modeled on LiveQuizInstructor.tsx's own question-selection
	// screen). Each question still carries the slug of the page it came from
	// (see IQuizQuestion.page), so per-page results (see PageQuizResults.tsx)
	// stay accurate even when a student practices several modules together.
	questions: IQuizQuestion[];
}

/*
	Renders an interactive multiple-choice quiz from an already-selected list
	of questions, presented one at a time in random order with randomly
	ordered answers. The student picks an answer, is told immediately whether
	it was right or wrong, then advances to the next question. A score summary
	is shown at the end.
*/
function PageQuiz({ questions }: IPageQuizProps): ReactElement {
	const [deck, setDeck] = useState<IShuffledQuestion[]>(() => buildQuiz(questions));
	const [index, setIndex] = useState(0);
	const [selected, setSelected] = useState<number | null>(null);
	const [correctCount, setCorrectCount] = useState(0);
	const [finished, setFinished] = useState(false);

	const restart = (source: IQuizQuestion[]): void => {
		setDeck(buildQuiz(source));
		setIndex(0);
		setSelected(null);
		setCorrectCount(0);
		setFinished(false);
	};

	// Reshuffle whenever the page (and therefore the question set) changes.
	useEffect(() => { restart(questions); }, [questions]);

	if (questions.length === 0) {
		return (
			<div className='quiz'>
				<p className='quiz-empty'>
					No practice questions found on this page. Add a
					<code> ## Practice Questions </code>
					section with a numbered question followed by indented answer
					bullets, listing the correct answer first.
				</p>
			</div>
		);
	}

	if (deck.length === 0) return <div className='quiz' />;

	if (finished) {
		const percent = Math.round((correctCount / deck.length) * 100);
		return (
			<div className='quiz'>
				<div className='quiz-results'>
					<h3 className='quiz-results-title'>Quiz complete</h3>
					<p className='quiz-results-score'>
						{ correctCount } of { deck.length } correct ({ percent }%)
					</p>
					<Button variant='outline-primary' onClick={() => restart(questions)}>
						Start over
					</Button>
				</div>
			</div>
		);
	}

	const safeIndex = Math.min(index, deck.length - 1);
	const question = deck[safeIndex];
	const answered = selected !== null;
	const gotItRight = answered && question.options[selected].isCorrect;
	const isLast = safeIndex === deck.length - 1;

	const choose = (optionIndex: number): void => {
		if (answered) return;

		const option = question.options[optionIndex];
		setSelected(optionIndex);
		if (option.isCorrect) setCorrectCount((count) => count + 1);

		// Non-blocking: the UI updates above regardless of what happens here.
		// question.page is the slug of the page this particular question came
		// from -- not necessarily the page the student started the quiz on.
		logQuizAnswer({
			code: question.code,
			answer: option.text,
		});
	};

	const next = (): void => {
		if (isLast) {
			setFinished(true);
			return;
		}
		setIndex(safeIndex + 1);
		setSelected(null);
	};

	const optionClass = (optionIndex: number): string => {
		const option = question.options[optionIndex];
		if (!answered) return 'quiz-option';
		if (option.isCorrect) return 'quiz-option is-correct';
		if (optionIndex === selected) return 'quiz-option is-wrong';
		return 'quiz-option is-muted';
	};

	const handleKey = (event: React.KeyboardEvent): void => {
		if (answered && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			next();
			return;
		}

		// Number keys pick an answer.
		const digit = Number(event.key);
		if (!answered && Number.isInteger(digit) && digit >= 1 && digit <= question.options.length) {
			event.preventDefault();
			choose(digit - 1);
		}
	};

	return (
		<div className='quiz' onKeyDown={handleKey}>
			<div className='quiz-progress'>
				Question { safeIndex + 1 } of { deck.length }
				<span className='quiz-score'>Score: { correctCount } / { safeIndex + (answered ? 1 : 0) }</span>
			</div>

			<div className='quiz-card'>
				<p className='quiz-prompt'>{ question.prompt }</p>

				<ul className='quiz-options'>
					{ question.options.map((option, optionIndex) => (
						<li key={option.text}>
							<button
								type='button'
								className={optionClass(optionIndex)}
								onClick={() => choose(optionIndex)}
								disabled={answered}
							>
								<span className='quiz-option-marker'>{ optionIndex + 1 }</span>
								<span className='quiz-option-text'>{ option.text }</span>
							</button>
						</li>
					)) }
				</ul>

				{ answered ? (
					<div className={`quiz-feedback${gotItRight ? ' is-correct' : ' is-wrong'}`} role='status'>
						{ gotItRight
							? 'Correct.'
							: `Not quite. The correct answer is: ${question.options.find((o) => o.isCorrect)?.text ?? ''}` }
					</div>
				) : (
					<div className='quiz-hint'>Select an answer.</div>
				) }
			</div>

			<ButtonGroup className='quiz-controls'>
				<Button variant='outline-secondary' onClick={() => restart(questions)}>
					Restart
				</Button>
				<Button variant='outline-primary' onClick={next} disabled={!answered}>
					{ isLast ? 'See results' : 'Next →' }
				</Button>
			</ButtonGroup>
		</div>
	);
}

export default PageQuiz;
