import React, { ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { IconDefinition, IconName } from '@fortawesome/free-solid-svg-icons';
import { faCircleCheck } from '@fortawesome/free-solid-svg-icons/faCircleCheck';
import { faCircleHalfStroke } from '@fortawesome/free-solid-svg-icons/faCircleHalfStroke';
import { faClock } from '@fortawesome/free-solid-svg-icons/faClock';
import { faCircleExclamation } from '@fortawesome/free-solid-svg-icons/faCircleExclamation';
import { faRotateLeft } from '@fortawesome/free-solid-svg-icons/faRotateLeft';

import { Mark } from '../../shared/studyMarks';
import { MARK_COLORS, MARK_NAMES, STARTED_COLOR, STARTED_NAME } from './studyFormat';

/*
	A chapter element's mark as a small icon. Each mark has its own shape, so
	it still reads without color (color-blind students, grayscale printouts):

		ring           not done
		half circle    started, not finished (dashboard only)
		check          done in the last week
		clock          review
		exclamation    review overdue
		arrow back     redo

	Always shown next to text that says the same thing (see elementStatus in
	studyFormat.ts); the icon's title names the state for anyone hovering.
*/

// An empty ring: the outline of Font Awesome's regular circle, which isn't installed.
const faRing: IconDefinition = {
	prefix: 'fas',
	iconName: 'ring' as IconName,
	icon: [512, 512, [], '', 'M464 256a208 208 0 1 0 -416 0 208 208 0 1 0 416 0zM0 256a256 256 0 1 1 512 0 256 256 0 1 1 -512 0z'],
};

const MARK_ICONS: Record<Mark, IconDefinition> = {
	none: faRing,
	green: faCircleCheck,
	light: faClock,
	red: faCircleExclamation,
	expired: faRotateLeft,
};

interface IMarkIconProps {
	mark: Mark;
	// Some of a not-done level is answered: show a half circle instead of the ring.
	started?: boolean;
}

export default function MarkIcon({ mark, started = false }: IMarkIconProps): ReactElement {
	const half = started && mark === 'none';
	const name = half ? STARTED_NAME : MARK_NAMES[mark];
	return (
		<span className='mark-icon' title={name} style={{ marginRight: 6 }}>
			<FontAwesomeIcon
				icon={half ? faCircleHalfStroke : MARK_ICONS[mark]}
				style={{ color: half ? STARTED_COLOR : MARK_COLORS[mark] }}
				aria-hidden='true'
			/>
		</span>
	);
}

// Every shape and what it means.
export function MarkLegend({ showStarted = false }: { showStarted?: boolean }): ReactElement {
	const entries: [string, ReactElement, string][] = [
		['none', <MarkIcon key='i' mark='none' />, 'not done'],
		...(showStarted ? [['started', <MarkIcon key='i' mark='none' started />, 'started'] as [string, ReactElement, string]] : []),
		['green', <MarkIcon key='i' mark='green' />, 'done in the last week'],
		['light', <MarkIcon key='i' mark='light' />, 'done 1-2 weeks ago: review'],
		['red', <MarkIcon key='i' mark='red' />, 'done 2-3 weeks ago: review overdue'],
		['expired', <MarkIcon key='i' mark='expired' />, 'done 3+ weeks ago: redo the level'],
	];
	return (
		<div className='small text-muted d-flex flex-wrap' style={{ gap: 14 }}>
			{ entries.map(([key, icon, text]) => <span key={key}>{ icon }{ text }</span>) }
		</div>
	);
}
