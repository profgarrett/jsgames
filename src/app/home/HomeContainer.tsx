import React, { ReactElement } from 'react';
import HomeBookshelf from './HomeBookshelf';

/*
	The site's home page: the bookshelf, the same for visitors and for
	signed-in students (see HomeBookshelf.tsx). Study progress lives inside
	each book now, on its front page and its chapters.
*/
export default function HomeContainer(): ReactElement {
	return <HomeBookshelf />;
}
