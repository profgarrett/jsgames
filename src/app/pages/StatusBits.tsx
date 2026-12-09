import React, { ReactElement } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons/faCircleQuestion';
import { faLock } from '@fortawesome/free-solid-svg-icons/faLock';

import MarkIcon from '../study/MarkIcon';
import { IChapterStatus } from './bookStatus';

/*
	Small status pieces shared by the book page, the chapter study bar and the
	contents panel. The mark icons themselves are MarkIcon.tsx's, so a
	chapter's status reads the same here as on the study pages.
*/

// A chapter's combined status (see combinedStatus in bookStatus.ts); a dash for reading-only chapters.
export function ChapterStatusIcon({ status }: { status: IChapterStatus }): ReactElement {
	if (!status.hasContent) return <span className='bookhome-none' title='Reading only' aria-hidden='true'>&ndash;</span>;
	return <MarkIcon mark={status.mark} started={status.started} />;
}

// Visitors: "?" beside "Sign in to track".
export function SignInIcon(): ReactElement {
	return (
		<span className='mark-icon' style={{ marginRight: 6 }}>
			<FontAwesomeIcon icon={faCircleQuestion} style={{ color: '#002855' }} aria-hidden='true' />
		</span>
	);
}

export function LockIcon(): ReactElement {
	return (
		<span className='mark-icon' style={{ marginRight: 6 }}>
			<FontAwesomeIcon icon={faLock} style={{ fontSize: '0.85em' }} aria-hidden='true' />
		</span>
	);
}
