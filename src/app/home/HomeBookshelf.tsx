import React, { ReactElement, useEffect, useState } from 'react';
import { Link } from 'react-router';

import CacheBuster from '../components/CacheBuster';
import { getUserFromBrowser } from '../components/Authentication';
import { faculty_sections } from '../if/ClassProgressContainer';
import BookCover from '../pages/BookCover';
import { BOOKS, hubSlug } from '../pages/bookCatalog';
import { loadBookHub } from '../pages/useBookHub';
import { IBookHub } from '../pages/PageBookHub';
import '../pages/book_theme.css';
import '../pages/book_home.css';

/*
	The site's home page, the same for everyone: the three books on a shelf.

	Every chapter is open to read without an account. Each book's front page
	(BookHome.tsx) and each chapter carry the study tools, which ask for a
	login. Site admins and section faculty also get their class-progress
	links in the note at the foot of the page.
*/

// "3 modules · 22 chapters", from the book's hub page once it has loaded.
const bookMeta = (hub: IBookHub | null | undefined): string => {
	if (!hub) return '';
	const chapters = hub.sections.reduce((n, s) => n + s.chapters.length, 0);
	return `${hub.sections.length} modules · ${chapters} chapters`;
};

export default function HomeBookshelf(): ReactElement {
	const [hubs, setHubs] = useState<Record<string, IBookHub | null>>({});
	const [isFaculty, setIsFaculty] = useState(false);
	const user = getUserFromBrowser();
	const signedIn = user.username !== '';

	useEffect(() => {
		document.body.classList.add('book-theme-body');
		return () => document.body.classList.remove('book-theme-body');
	}, []);

	useEffect(() => {
		let ignore = false;
		for (const book of BOOKS) {
			void loadBookHub(hubSlug(book.course), book.course).then((hub) => {
				if (!ignore) setHubs((prev) => ({ ...prev, [book.course]: hub }));
			});
		}
		return () => { ignore = true; };
	}, []);

	// Class progress is for site admins and anyone recorded as faculty on a section.
	useEffect(() => {
		if (!signedIn) return;
		fetch('/api/sections', { credentials: 'include' })
			.then((response) => response.json())
			.then((json) => setIsFaculty(faculty_sections(Array.isArray(json) ? json : []).length > 0))
			.catch(() => setIsFaculty(false));
	}, [signedIn]);

	const teaches = user.isAdmin || isFaculty;

	return (
		<div className='shelf-page'>
			<CacheBuster />
			<div className='shelf-kicker'>Nathan Garrett, PhD CPA, Teaching Assistant Professor, West Virginia University</div>
			<h1 className='shelf-title'>Free data analysis books</h1>
			<div className='shelf-rule' />
			<p className='shelf-lead'>
				These are free books and notes for my classes at WVU.
				Sign in with Google to get access to flashcards, problem sets, and tutorials.
			</p>
			<section className='shelf' aria-label='Books'>
				<div className='shelf-row'>
					{ BOOKS.map((book) => (
						<BookCover key={book.course} book={book} to={`/pages/${hubSlug(book.course)}`} />
					)) }
				</div>
				<div className='shelf-board' aria-hidden='true' />
				<div className='shelf-row shelf-info'>
					{ BOOKS.map((book) => (
						<div key={book.course}>
							<h2><Link to={`/pages/${hubSlug(book.course)}`}>{ book.title }</Link></h2>
							<p>{ book.blurb }</p>
							<div className='shelf-meta'>{ bookMeta(hubs[book.course]) }</div>
							{ book.restricted
								? <div className='shelf-restricted'>Contact Dr. Garrett to be addeded to the class.</div>
								: null }
							<Link className='shelf-open' to={`/pages/${hubSlug(book.course)}`}>Open book &rarr;</Link>
						</div>
					)) }
				</div>
			</section>

			{ teaches ? (
				<section className='shelf-note' aria-labelledby='shelf-teaching'>
					<div>
						<h2 id='shelf-teaching'>Your classes</h2>
						<p>Progress for the sections you teach.</p>
					</div>
					<div className='shelf-note-links'>
						<Link to='/study/class'>Study progress</Link>
						<Link to='/ifgame/progress'>Tutorial progress</Link>
						{ user.isAdmin ? <Link to='/admin'>Admin</Link> : null }
					</div>
				</section>
			) : (
				<section className='shelf-note' aria-labelledby='shelf-teaching'>
					<div>
						<h2 id='shelf-teaching'>Teaching with these books?</h2>
						<p>Set up a class section to see your students&apos; progress and run live quizzes.</p>
					</div>
					<div className='shelf-note-links'>
						<a href='mailto:profgarrett@gmail.com'>Email profgarrett@gmail.com</a>
					</div>
				</section>
			) }
		</div>
	);
}
