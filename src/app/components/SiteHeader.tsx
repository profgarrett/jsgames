import React, { ReactElement, useEffect, useState } from 'react';
import { Container, Nav, Navbar, Row, Col } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';

import { getUserFromBrowser } from './Authentication';
import useBookHub from '../pages/useBookHub';
import { loginUrl } from '../pages/bookStatus';
import '../pages/book_theme.css';

/*
	Slug of the reading page at `pathname` ("/pages/course_dv/dv40-colors/index"
	-> "course_dv/dv40-colors/index"), or '' for anything else, including the
	/pages section picker and /pages/list, which have no single course.
*/
const getBookSlug = (pathname: string): string => {
	if (!pathname.startsWith('/pages/') || pathname === '/pages/list') return '';
	try {
		return decodeURIComponent(pathname.slice('/pages/'.length)).replace(/\/+$/, '');
	} catch {
		return '';
	}
};

/**
	The site's single navbar, rendered once in index.jsx above <Routes>.

	The Admin link appears only for the site administrator. This is cosmetic --
	user_require_admin on every /api/admin route is the actual boundary.

	On the home page (the bookshelf) and the reading pages (/pages/...) it
	renders as a light, book-style header -- carrying the course's title (from
	its hub page, see useBookHub.ts) inside a book -- with a Sign in link for
	visitors, who can read every chapter without an account. Everywhere else
	it is the dark Bootstrap navbar.

	Note this renders for logged-out visitors too. Do not
	wrap it in ForceLogin, or the landing page will bounce to /login.
*/
export default function SiteHeader(): ReactElement {
	// getUserFromBrowser() reads a module-level cache, not state. index.jsx
	// populates it before the first render, but a login later in the same page
	// load would not re-render this component -- hence state plus a mount
	// effect, so the Admin link is not missing after logging in.
	const [isAdmin, setIsAdmin] = useState(getUserFromBrowser().isAdmin);
	const [username, setUsername] = useState(getUserFromBrowser().username);

	// Deploy date/time, pulled from the same /meta.json that CacheBuster polls
	// for the build hash. Admin-only, purely informational.
	const [deployDt, setDeployDt] = useState<string | null>(null);

	// meta.json is only written by the production build (build_metajson.js) and,
	// even then, only ends up reachable at the site root once deployed. The dev
	// server (--static build) roots the build/ folder itself at '/', so a fetch
	// would 404 as /meta.json locally -- same reason CacheBuster skips itself on
	// localhost. Rather than hide the control there, show a fixed dev-mode label.
	const [isLocalhost] = useState(
		document.location.href.substr(0, 'http://localhost'.length) === 'http://localhost'
	);

	const location = useLocation();
	const isBookRoute = location.pathname === '/' || location.pathname === '/pages' || location.pathname.startsWith('/pages/');
	const hub = useBookHub(isBookRoute ? getBookSlug(location.pathname) : '');

	useEffect(() => {
		setIsAdmin(getUserFromBrowser().isAdmin);
		setUsername(getUserFromBrowser().username);
	}, []);

	useEffect(() => {
		if (!isAdmin || isLocalhost) return;

		fetch(`/meta.json?${new Date().getTime()}`, { cache: 'no-cache' })
			.then(response => response.json())
			.then(json => {
				if (typeof json.dt === 'string') setDeployDt(json.dt);
			})
			.catch(() => {
				// Not critical -- just don't show a deploy time.
			});
	}, [isAdmin, isLocalhost]);

	const deployText = isAdmin && (isLocalhost || deployDt)
		? (isLocalhost ? 'localhost dev mode' : `Deployed ${new Date(deployDt as string).toLocaleString()}`)
		: null;

	if (isBookRoute) {
		return (
			<header className='book-header'>
				<div className='book-header-inner'>
					<div>
					<Link to="/" aria-label="Home">
					<svg style={{ marginRight: '0.5rem', verticalAlign: 'text-bottom', color: 'black' }}
						aria-hidden="true"
						focusable="false"
						viewBox="0 0 24 24"
						width="24"
						height="24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					>
						<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
						<polyline points="9 22 9 12 15 12 15 22" />
					</svg>
					</Link>

					{hub && hub.title
						? <Link to={`/pages/${hub.rootSlug}`} className='book-header-brand'>{hub.title}</Link>
						: <Link to='/' className='book-header-brand'>Nathan Garrett's Books</Link>}

					</div>

					<nav className='book-header-nav' aria-label='Site'>
						<Link to='/live'>Live</Link>
						{isAdmin ? <Link to='/admin'>Admin</Link> : null}
						{deployText ? <span className='book-header-deploy'>{deployText}</span> : null}
						{username
							? <span className='book-header-user'>{username} <a href='/logout'>Sign out</a></span>
							: <a className='book-header-signin' href={loginUrl(location.pathname + location.search)}>Sign in</a>}
					</nav>
				</div>
			</header>
		);
	}

	return (
		<Container fluid style={{  }}>
			<Row><Col>
		<Navbar bg='dark' variant='dark'>
			<Container fluid>
				<Navbar.Brand href='/'>Nathan Garrett's Books</Navbar.Brand>
				<Nav>
					<Nav.Link as={Link} to='/live'>Live</Nav.Link>
				{isAdmin
					? <Nav.Link as={Link} to='/admin'>Admin</Nav.Link>
					: null}
				</Nav>
				{deployText
					? <Navbar.Text
							className='ms-auto'
							style={{ fontSize: '0.75rem', opacity: 0.6 }}
						>
							{deployText}
						</Navbar.Text>
					: null}
			</Container>
		</Navbar>
		</Col></Row>
		</Container>
	);
}
