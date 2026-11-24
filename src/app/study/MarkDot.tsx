import React, { ReactElement } from 'react';

import { Mark } from '../../shared/studyMarks';
import { MARK_COLORS, MARK_NAMES } from './studyFormat';

/*
	A chapter element's mark as a small colored dot. Always shown next to text
	that says the same thing (see elementStatus in studyFormat.ts); the dot's
	title names the color for anyone hovering.
*/
export default function MarkDot({ mark }: { mark: Mark }): ReactElement {
	return (
		<span
			title={MARK_NAMES[mark]}
			aria-hidden='true'
			style={{
				display: 'inline-block', width: 12, height: 12, borderRadius: '50%', marginRight: 6, verticalAlign: '-1px',
				background: MARK_COLORS[mark], border: '1px solid rgba(0,0,0,0.25)',
			}}
		/>
	);
}

// The four colors and what each means.
export function MarkLegend(): ReactElement {
	const entries: [Mark, string][] = [
		['none', 'not done, or done 3+ weeks ago (redo the level)'],
		['green', 'done in the last week'],
		['light', 'done 1-2 weeks ago: review'],
		['red', 'done 2-3 weeks ago: review'],
	];
	return (
		<div className='small text-muted d-flex flex-wrap' style={{ gap: 14 }}>
			{ entries.map(([mark, text]) => <span key={mark}><MarkDot mark={mark} />{ text }</span>) }
		</div>
	);
}
