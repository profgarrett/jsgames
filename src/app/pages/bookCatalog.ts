/*
	The books on the shelf: one per course hub (static/pages/course_xxx/index.md).

	The hub page supplies each book's chapters and its course description;
	this list adds what the hub does not say -- the short blurb under the
	cover on the home page, and the cover's colors and picture. Order here is
	shelf order.
*/

export type CoverMotif = 'flowchart' | 'bars' | 'scatter';

export interface IBookInfo {
	// Course folder, "course_ais".
	course: string;
	title: string;
	blurb: string;
	// Cover background, and the color of the rule and picture on it.
	color: string;
	accent: string;
	motif: CoverMotif;
	// Shown to everyone, but opened only by students in a section linked to
	// this course (sections.course) and by admins. Interface only: the page
	// files stay public, as they are on GitHub.
	restricted?: boolean;
}

export const BOOKS: IBookInfo[] = [
	{
		course: 'course_ais',
		title: 'AIS Course Notes',
		blurb: 'Restricted to students in ACCT 321. This supports our textbook by offering additional materials covering Excel core skills, ERP and business processes, systems development, and controls.',
		color: '#002855',
		accent: '#C9A227',
		motif: 'flowchart',
		restricted: true,
	},
	{
		course: 'course_dv',
		title: 'Business Data and Visualization',
		blurb: 'SQL, Power BI and Tableau, with Hart Outdoors, a week-by-week story that puts each skill to work.',
		color: '#7A2E14',
		accent: '#F2C9A8',
		motif: 'bars',
	},
	{
		course: 'course_model',
		title: 'Modeling with Python',
		blurb: 'Pandas, regression, and machine learning from decision trees to neural networks and XGBoost.',
		color: '#1E4636',
		accent: '#E8D9A0',
		motif: 'scatter',
	},
];

// The hub page of a course: "course_ais" -> "course_ais/index".
export const hubSlug = (course: string): string => `${course}/index`;

export const bookForCourse = (course: string): IBookInfo | null => BOOKS.find((b) => b.course === course) ?? null;

// Is this page a course's hub ("course_ais/index")? Those render as the book's front page.
export const isCourseHubSlug = (slug: string): boolean => /^course_[a-z0-9_-]+\/index$/.test((slug ?? '').replace(/^\/+|\/+$/g, ''));

// The course folder a page slug belongs to: "course_ais/ais08-fraud/index" -> "course_ais".
export const courseOfSlug = (slug: string): string => {
	const first = (slug ?? '').replace(/^\/+/, '').split('/')[0] ?? '';
	return /^course_[a-z0-9_-]+$/.test(first) ? first : '';
};

/*
	May this user open the book? Open books: always. Restricted books: admins,
	and users whose sections link to the course (`linked`, from GET
	/api/study/courses). Visitors have no linked courses.
*/
export const canOpenBook = (
	book: IBookInfo | null,
	user: { username: string; isAdmin: boolean },
	linked: string[],
): boolean => {
	if (!book || !book.restricted) return true;
	if (user.isAdmin) return true;
	return user.username !== '' && linked.includes(book.course);
};
