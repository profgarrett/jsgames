import React, { ReactElement } from 'react';
import { Link } from 'react-router';

import { IBookInfo } from './bookCatalog';
import { loginUrl } from './bookStatus';
import './book_home.css';

/*
	Shown in place of a restricted book's pages (front page or any chapter)
	to anyone who is not enrolled in a section linked to the course.
*/
export default function BookRestricted({ book, signedIn, target }: { book: IBookInfo; signedIn: boolean; target: string }): ReactElement {
	return (
		<div className='book-restricted' role='alert'>
			<h1>{ book.title } is for students enrolled in the class.</h1>
			<p>Contact your professor to be added to the class section.</p>
			{ signedIn
				? null
				: <p>Already enrolled? <Link to={loginUrl(target)}>Sign in</Link>.</p> }
			<p><Link to='/'>&larr; Back to the library</Link></p>
		</div>
	);
}
