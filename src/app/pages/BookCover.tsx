import React, { ReactElement } from 'react';
import { Link } from 'react-router-dom';

import { CoverMotif, IBookInfo } from './bookCatalog';
import './book_home.css';

/*
	A book's cover, drawn in CSS and SVG: a colored board with a darker spine,
	the title, a small picture for the subject and the author. Used on the
	bookshelf home page (large, a link into the book) and at the top of each
	book's front page (small, decoration only).
*/

const Motif = ({ motif, accent }: { motif: CoverMotif; accent: string }): ReactElement => {
	if (motif === 'bars') {
		return (
			<svg className='book-cover-motif' viewBox='0 0 150 104' aria-hidden='true' focusable='false'>
				<g fill={accent}>
					<rect x='8' y='58' width='18' height='44' />
					<rect x='34' y='36' width='18' height='66' />
					<rect x='60' y='68' width='18' height='34' />
					<rect x='86' y='18' width='18' height='84' />
					<rect x='112' y='46' width='18' height='56' />
				</g>
				<path d='M2 103h146' stroke={accent} strokeWidth='2' />
			</svg>
		);
	}
	if (motif === 'scatter') {
		const points = [[14, 90], [30, 80], [38, 88], [56, 66], [68, 58], [80, 64], [96, 40], [110, 44], [124, 22], [138, 18]];
		return (
			<svg className='book-cover-motif' viewBox='0 0 150 104' aria-hidden='true' focusable='false'>
				<g fill='#BFDCC8'>
					{ points.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r='4' />) }
				</g>
				<path d='M6 98L146 10' stroke={accent} strokeWidth='2.5' />
			</svg>
		);
	}
	return (
		<svg className='book-cover-motif' viewBox='0 0 150 104' aria-hidden='true' focusable='false' fill='none' stroke={accent} strokeWidth='2'>
			<rect x='8' y='4' width='52' height='24' rx='2' />
			<path d='M34 28v12' />
			<path d='M34 40l20 13-20 13-20-13z' />
			<path d='M54 53h30' />
			<rect x='84' y='41' width='58' height='24' rx='12' />
			<path d='M34 66v12' />
			<rect x='8' y='78' width='52' height='22' rx='2' />
		</svg>
	);
};

interface IBookCoverProps {
	book: IBookInfo;
	// Where the cover leads; without it the cover is decoration only.
	to?: string;
	small?: boolean;
}

export default function BookCover({ book, to, small = false }: IBookCoverProps): ReactElement {
	const body = (
		<>
			<span className='book-cover-spine' />
			<span className='book-cover-body'>
				<span>
					<span className='book-cover-kicker'>Textbook</span>
					<span className='book-cover-title'>{ book.title }</span>
					<span className='book-cover-rule' style={{ background: book.accent }} />
				</span>
				{ small ? null : <Motif motif={book.motif} accent={book.accent} /> }
				<span className='book-cover-author'>Nathan Garrett</span>
			</span>
		</>
	);
	const className = `book-cover${small ? ' is-small' : ''}`;
	const style = { background: book.color };

	return to
		? <Link to={to} className={className} style={style} aria-label={`Open ${book.title}`}>{ body }</Link>
		: <div className={className} style={style} aria-hidden='true'>{ body }</div>;
}
