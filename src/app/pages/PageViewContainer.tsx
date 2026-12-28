import React, { ReactElement, useEffect, useState } from 'react';
import { useParams } from 'react-router';

import { Message, Loading } from '../components/Misc';
import iPage from './iPage';
import PageView from './PageView';
import BookHome from './BookHome';
import BookRestricted from './BookRestricted';
import { isCourseHubSlug, bookForCourse, courseOfSlug, canOpenBook } from './bookCatalog';
import { useLinkedCourses } from './useStudyData';
import { getUserFromBrowser } from '../components/Authentication';

export const requestPage = async (slug: string): Promise<iPage> => {
	const encodedSlug = slug.split('/').map(encodeURIComponent).join('/');
	const response = await fetch('/api/pages/' + encodedSlug, {
		method: 'get',
		credentials: 'include',
		headers: {
			'Accept': 'application/json',
			'Content-Type': 'application/json'
		}
	});

	if (!response.ok) throw new Error('Page not found');
	return response.json();
};

export const getParentPageSlugs = (slug: string): string[] => {
	const parts = slug.split('/').filter(Boolean);
	if (parts.length <= 1) return [];

	const directoryParts = parts.slice(0, -1);
	const includeDirectoryPage = parts[parts.length - 1] !== 'index';
	const maxPrefixLength = includeDirectoryPage ? directoryParts.length : directoryParts.length - 1;

	const parentSlugs: string[] = [];
	for (let i = 1; i <= maxPrefixLength; i++) {
		const prefix = directoryParts.slice(0, i).join('/');
		if (prefix) parentSlugs.push(`${prefix}/index`);
	}

	return parentSlugs;
};

// Renders a single markdown page. Fetches /api/pages/:slug and converts the
// markdown to sanitized HTML in the browser. Open to visitors: reading needs
// no account (the study tools on the page ask for one themselves).
//
// A course hub (course_ais/index) is a book's front page, BookHome.tsx.
// Every other page is laid out as a book (see PageView.tsx and book_theme.css): the
// course's chapters on the left and this chapter's sections on the right,
// which replaces the breadcrumb trail this container used to render.
// getParentPageSlugs above is still used to find the course hub page (see
// getModuleScope in PageModuleLinks.ts).
export default function PageViewContainer(): ReactElement {
	// Errors only: while a page loads, the spinner alone shows it (no banner).
	const [message, setMessage] = useState('');
	const [messageStyle, setMessageStyle] = useState('');
	const [isLoading, setIsLoading] = useState(true);
	const [page, setPage] = useState<iPage | null>(null);

	const params = useParams();
	const slug = params['*'] ? params['*'] : '';

	// Restricted books (bookCatalog.ts): everyone sees them on the shelf, but
	// only enrolled students and admins get the pages. Interface only.
	const book = bookForCourse(courseOfSlug(slug));
	const linked = useLinkedCourses();
	const user = getUserFromBrowser();
	const gated = !!book?.restricted && !user.isAdmin;
	const waitingForAccess = gated && linked === null;
	const blocked = gated && linked !== null && !canOpenBook(book, user, linked);

	useEffect(() => {
		let ignore = false;

		const loadPage = async (): Promise<void> => {
			setIsLoading(true);
			setMessage('');

			if (!slug) {
				if (!ignore) {
					setPage(null);
					setMessage('');
					setMessageStyle('');
					setIsLoading(false);
				}
				return;
			}

			try {
				const currentPage = await requestPage(slug);
				if (!ignore) {
					setPage(currentPage);
					setMessage('');
					setMessageStyle('');
					setIsLoading(false);

					// Chapter links in the contents panel navigate without a full
					// reload, so start each new chapter at the top -- unless the
					// address points at a section (#heading) within it.
					if (!window.location.hash) window.scrollTo(0, 0);
				}
			} catch (error) {
				if (!ignore) {
					setPage(null);
					setMessage('Error: ' + (error as Error).message);
					setMessageStyle('Error');
					setIsLoading(false);
				}
			}
		};

		void loadPage();
		return () => {
			ignore = true;
		};
	}, [slug]);

	if (blocked && book) {
		return (
			<div className='book-page'>
				<BookRestricted book={book} signedIn={user.username !== ''} target={`/pages/${slug}`} />
			</div>
		);
	}

	if (waitingForAccess) {
		return (
			<div className='book-page'>
				<Loading loading={true} />
			</div>
		);
	}

	return (
		<div className='book-page'>
			<Message message={message} style={messageStyle} />
			<Loading loading={isLoading} />
			{ page && isCourseHubSlug(page.slug) ? <BookHome key={page.slug} page={page} /> : <PageView page={page} /> }
		</div>
	);
}
