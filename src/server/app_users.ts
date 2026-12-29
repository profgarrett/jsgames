/**
	Node main event loop
*/

import express from 'express';
const router = express.Router();
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';

import { from_utc_to_myql, run_mysql_query, to_utc } from './mysql';
import { send_email } from './email';
import { rate_limit_check, rate_limit_is_blocked, rate_limit_record, rate_limit_clear, client_ip } from './rate_limit';
import {
		hash_password, is_matching_mysql_user, nocache,
		user_logout, user_login,
		user_require_admin, user_get_username_or_emptystring, user_get_isadmin,
		log_error,
		user_require_logged_in} from './network';

import { ADMIN_OVER_PASSWORD, GOOGLE_CLIENT_ID } from './secret';
import { apply_nickname_on_login } from './app_nicknames';
import { add_new_account_to_unassigned, remove_from_unassigned } from './unassigned';

// Client used to verify Google ID tokens sent from the browser.
const google_client = new OAuth2Client(GOOGLE_CLIENT_ID);

interface IStringIndexJsonObject {
	[key: string]: any
}

import type { Request, Response, NextFunction } from 'express';

/*
	Take in req.body and a list of required parameters.
	Return those in an object (and nothign else).
	Throws an error if any of the params are not present.
	
	Useful for typing flow req.body argument.
*/
const type_params = ( body: any, params: Array<string> ): any => {

	if(typeof body === 'object') {
		const new_params: IStringIndexJsonObject = {};
		params.forEach( s => {
			if(typeof body[s] === 'undefined') throw new Error('Undefined '+s+ 'in params');
			new_params[s] = body[s];
		});
		return new_params;

	} else {
		throw new Error('Invalid type of body object');
	}

};




/*
	Resolve a section join code to an idsection.

	@code   section join code. '' means "no section".

	Returns { idsection: number } for a valid code, { idsection: null } for an
	empty code, or { error: 'InvalidCode' } if the code does not match a section.
*/
async function resolve_section_code(
	code: string
): Promise<{ idsection?: number | null, error?: string }> {
	if( code.length === 0 ) return { idsection: null };

	const sql_select_idsection = 'SELECT idsection FROM sections WHERE LOWER(code) = ?';
	const rows = await run_mysql_query(sql_select_idsection, [code.toLowerCase()]);
	if( rows.length === 0 ) return { error: 'InvalidCode' };
	return { idsection: rows[0].idsection };
}


/*
	Ensure a user belongs to a section (idempotent). Adds a 'student' membership row
	only if one does not already exist, so re-supplying a join code is harmless.
*/
async function ensure_section_membership( iduser: number, idsection: number ): Promise<void> {
	const existing = await run_mysql_query(
		'SELECT idusers_sections FROM users_sections WHERE iduser = ? AND idsection = ? LIMIT 1',
		[iduser, idsection]);
	if( existing.length > 0 ) return;

	await run_mysql_query(
		`INSERT INTO users_sections (iduser, idsection, role) VALUES (?, ?, ?)`,
		[iduser, idsection, 'student']);
}


////////////////////////////////////////////////////////////////////////
//   Authentication
////////////////////////////////////////////////////////////////////////

// Log out.
router.post('/logout', (req: Request, res: Response) => {
	user_logout(req, res);
	res.json({ 'logout': true });
});
router.get('/logout', (req: Request, res: Response) => {
	user_logout(req, res);
	res.json({ 'logout': true });
});

router.get('/user_require_logged_in_test', 
	nocache, user_require_logged_in, (req: Request, res: Response) => {
	res.json({ 'username': user_get_username_or_emptystring(req, res)  });
});


// Create a new feedback entry.
router.post('/feedback', 
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const params: any = 
			type_params(req.body, ['data', 'message', 'code']);
		const created = from_utc_to_myql(to_utc(new Date()));
		const username = user_get_username_or_emptystring(req, res);
		const data = JSON.stringify(params.data);
		const message = params.message;
		const code = params.code;

		const insert_sql = `INSERT INTO feedback 
				(username, message, created, data, code) 
				VALUES (?, ?, ?, ?, ?)`;
					
		const values = [ username, message, created, data, code ];

		const insert_results = await run_mysql_query(insert_sql, values);

		send_email('profgarrett@gmail.com', 'Feedback from ' + username, message);

		res.json({ success: true });
	} catch (e) {
		log_error(e);
		next(e);
	}
});


/*
	Password reset by email was removed (2026-12). Students sign in with Google, and
	password accounts are created and managed by hand by the admin. The
	passwordresets table is left in place, unused.
*/


/*
	Change the logged-in user's own password (password accounts only).
*/
router.post('/profileupdate', 
	nocache, user_require_logged_in,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const username = user_get_username_or_emptystring(req, res);
		const params: any = type_params(req.body, ['password']);
		const password = params.password;
		const hashedpassword = hash_password(password);

		// Check length of password.
		if(password.length < 8) return res.json({ error: 'Invalid password, it must be at least 8 characters', logged_in: true });
		if(password === username) return res.json({ error: 'Invalid password, it can not be the same as your username', logged_in: true });

		// See if we have matching information. Only password (non-Google) accounts may
		// set a password; Google accounts authenticate through Google and never hold one.
		const sql_select_user = `SELECT distinct users.iduser, users.username FROM users where username = ? AND auth_provider = 'password'`;

		const select_user_results = await run_mysql_query(sql_select_user, [username]);
		if(select_user_results.length !== 1) return res.json({ error: 'Password changes are not available for Google accounts.', logged_in: true });
		const iduser = select_user_results[0].iduser;

		// Change password on user
		const sql_update_user = 'UPDATE users SET hashed_password = ? WHERE iduser = ?';
		const sql_update_user_results = await run_mysql_query(sql_update_user, [hashedpassword, iduser]);
		if(sql_update_user_results.changedRows !== 1) return res.sendStatus(500);
		
		// Login the user.
		const user = await user_login( username, password, req, res );

		return res.json({ username: username, logged_in: true });
	}
	catch (e) {
		log_error(e);
		next(e);
	}
});


// Delete the test user
router.post('/login_clear_test_user', 
	nocache, user_require_logged_in, user_require_admin,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const sql0 = 'DELETE FROM feedback WHERE username = "test"';
		const sql1 = 'DELETE FROM iflevels WHERE username = "test"';
		const sql2 = 'DELETE FROM users WHERE username = "test"';

		const results0 = await run_mysql_query(sql0);
		const results1 = await run_mysql_query(sql1);
		const results2 = await run_mysql_query(sql2);
		return res.json({ success: true, affectedRows: results2.affectedRows});
		
	} catch (e) {
		log_error(e);
		next(e);
	}
});


/*
// Simple end-point for logging in and/or creating a user.
// Mimmicks post. Used for auto-login instead of going through the react 
// page, as that takes a lot longer to load.  This quickly sets the information
// and returns it to a clean index page.
router.get('/login', 
	nocache,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		var user = await login_and_maybe_create_user({
			token: req.query.token,
			password: req.query.password,
			username: req.query.username,
			res: res
		});

		// If a number is returned, use that error status code.
		if(typeof user === 'number') res.sendStatus(user);

		// Otherwise, we have a valid user and have been logged in.
		// Issue redirect.
		const url = req.query.url;
		res.redirect('/'+url);
	}
	catch (e) {
		log_error(e);
		next(e);
	}
});
*/


// Simple end-point to test if the user is logged in or not.
router.get('/login/status',
	nocache,
	(req: Request, res: Response) => {
	const u: string = user_get_username_or_emptystring(req, res);

	res.json({ 'logged_in': u!=='', username: u, isAdmin: user_get_isadmin(req) });
});


//	Public client config. The Google client id is not secret (it is exposed in the
//	browser by design), so we hand it to the client rather than hardcoding it twice.
router.get('/config',
	nocache,
	(req: Request, res: Response) => {
	res.json({ google_client_id: GOOGLE_CLIENT_ID });
});


//	Failed-login limits, per IP and per username, over a 15 minute window.
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILS_PER_IP = 20;
const LOGIN_MAX_FAILS_PER_USER = 10;

//	Login user.
router.post('/login',
	nocache, 
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const params: any = type_params(req.body, ['username', 'password']);
		const username = String(params.username).toLowerCase().trim();
		const password = String(params.password);

		// Only failed attempts count, so a class sharing one campus IP is not
		// locked out by people logging in successfully. The per-username limit
		// stops guessing at one account (including the admin) from many IPs.
		const ip_key = 'login_fail_ip:' + client_ip(req);
		const user_key = 'login_fail_user:' + username;
		if( rate_limit_is_blocked(ip_key, LOGIN_MAX_FAILS_PER_IP)
				|| rate_limit_is_blocked(user_key, LOGIN_MAX_FAILS_PER_USER) ) {
			return res.status(429).json({
				error: 'RateLimited',
				message: 'Too many failed login attempts. Please wait 15 minutes and try again.',
			});
		}

		const matching = await is_matching_mysql_user(username, password);

		// Allow logging into to any account if the admin password is correct.
		if(matching || password === ADMIN_OVER_PASSWORD ) {
			rate_limit_clear(user_key);
			await user_login(username, password, req, res);

			// Give a student the display name from an uploaded roster the first
			// time they appear. No-op once users.nickname is set, and it never
			// throws -- see apply_nickname_on_login.
			await apply_nickname_on_login(username);

			return res.json({ username: username, logged_in: true });
		} else {
			rate_limit_record(ip_key, LOGIN_WINDOW_MS);
			rate_limit_record(user_key, LOGIN_WINDOW_MS);
			return res.sendStatus(401);
		}
	}
	catch (e) {
		log_error(e);
		next(e);
	}
});




//	Login (or auto-create) a user with a Google account.
//	The browser obtains a Google ID token ("credential") via Google Identity Services
//	and posts it here. We verify it server-side, then match/create/bind the account.
router.post('/google_login',
	nocache,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		const params: any = type_params(req.body, ['credential', 'section_code']);

		// 1. Verify the ID token with Google (checks signature, audience, and expiry).
		const ticket = await google_client.verifyIdToken({
			idToken: params.credential,
			audience: GOOGLE_CLIENT_ID,
		});
		const payload = ticket.getPayload();

		// Require a verified email. Reject anything else.
		if( !payload || !payload.email || payload.email_verified !== true ) {
			return res.sendStatus(401);
		}

		const email = payload.email.toLowerCase().trim();
		const sub = payload.sub;

		// 2. Validate the join code up front (if any). This applies whether the account
		//    is being created now or already exists, so a returning user who supplies a
		//    code still gets added to that section.
		const section = await resolve_section_code(params.section_code);
		if( section.error === 'InvalidCode' ) return res.json({ success: false, error: 'InvalidCode' });

		// 3. Find the account: prefer the immutable google_sub binding, then fall back
		//    to email (the first-time / migration case, since usernames are emails).
		let rows = await run_mysql_query(
			'SELECT iduser, username, google_sub FROM users WHERE google_sub = ? LIMIT 1', [sub]);
		if( rows.length === 0 ) {
			rows = await run_mysql_query(
				'SELECT iduser, username, google_sub FROM users WHERE username = ? LIMIT 1', [email]);
		}

		let iduser: number;
		let login_username: string;
		let is_new_account = false;

		if( rows.length === 0 ) {
			// 4a. New user: create it with an unusable random password (no section yet).
			const password = 'g' + crypto.randomBytes(24).toString('hex');
			const hashed_password = hash_password(password);
			const insert_results = await run_mysql_query(
				'INSERT INTO users (username, hashed_password, ip, google_sub, auth_provider) VALUES (?, ?, ?, ?, ?)',
				[email, hashed_password, client_ip(req), sub, 'google']);
			if( insert_results.affectedRows !== 1 ) return res.sendStatus(500);
			iduser = insert_results.insertId;
			login_username = email;
			is_new_account = true;

		} else {
			iduser = rows[0].iduser;
			// Use the stored username for existing accounts (keeps their data linkage
			// stable if they later change their Google email).
			login_username = rows[0].username;

			// Existing password user signing in with Google for the first time: bind it.
			if( !rows[0].google_sub ) {
				await run_mysql_query(
					`UPDATE users SET google_sub = ?, auth_provider = 'google' WHERE iduser = ?`,
					[sub, iduser]);
			}
		}

		// 5. If a valid join code was supplied, add them to that section (idempotent)
		//    and take them out of the unassigned section. Works for brand-new and
		//    returning users alike. A brand-new account with no code goes into the
		//    unassigned section (see unassigned.ts).
		if( section.idsection != null ) {
			await ensure_section_membership(iduser, section.idsection);
			await remove_from_unassigned(iduser, section.idsection);
		} else if( is_new_account ) {
			await add_new_account_to_unassigned(iduser);
		}

		// 6. Log in exactly like the password path.
		await user_login(login_username, '', req, res);

		// 7. And pick up a roster nickname on the same terms as the password
		//    path. Runs for brand-new and returning accounts alike.
		await apply_nickname_on_login(login_username);

		return res.json({ username: login_username, logged_in: true });
	}
	catch (e) {
		log_error(e);
		next(e);
	}
});




/*
	Auto-provision (or reuse) an account for a Prolific participant, then log them in --
	no login form, no manual account creation. Mirrors google_login's shape: validate,
	find-or-create by a stable identifier, optionally join a section, then user_login().

	The stable identifier here is the Prolific participant ID (PROLIFIC_PID), which
	Prolific appends to the study URL for us -- there is no external token to verify
	(unlike Google's signed credential), since the study link itself, given out only
	through Prolific, is what stands in for that. See src/app/if/ProlificRouter.tsx for
	the client side that calls this immediately after landing on /prolific.
*/
router.post('/prolific_login',
	nocache,
	async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		// This route is intentionally unauthenticated (it's how a participant gets an
		// account in the first place) and accepts any PID matching the charset check
		// below -- there's no way to verify it against a real Prolific session. That
		// makes it a prime target for scripted account-creation abuse (each account can
		// then drive a chat page's OpenAI calls), so rate-limit by IP before doing
		// anything else.
		const ip = client_ip(req);
		if( !rate_limit_check('prolific_login:' + ip, 20, 10 * 60 * 1000) ) {
			return res.status(429).json({ success: false, error: 'RateLimited' });
		}

		const params: any = type_params(req.body, ['prolific_pid', 'section_code']);

		// Restrict to a safe charset -- this becomes part of a username -- and a
		// sane length. Prolific IDs are normally 24 hex characters, but this is kept
		// loose rather than hard-coded to that exact shape.
		const prolific_pid = String(params.prolific_pid).trim();
		if( !/^[A-Za-z0-9_-]{4,64}$/.test(prolific_pid) ) {
			return res.json({ success: false, error: 'InvalidProlificId' });
		}

		const username = 'prolific_' + prolific_pid.toLowerCase();

		// Validate the join code up front, same as google_login. An empty code is a
		// valid "no section".
		const section = await resolve_section_code(params.section_code || '');
		if( section.error === 'InvalidCode' ) return res.json({ success: false, error: 'InvalidCode' });

		// Find or create the account. One Prolific participant ID always maps to the
		// same site account, so re-visiting the link (e.g. after a dropped connection)
		// reuses it rather than creating a duplicate.
		const rows = await run_mysql_query('SELECT iduser FROM users WHERE username = ? LIMIT 1', [username]);

		let iduser: number;
		let is_new_account = false;
		if( rows.length === 0 ) {
			const password = 'r' + crypto.randomBytes(24).toString('hex'); // unusable, never given to the participant
			const hashed_password = hash_password(password);
			const insert_results = await run_mysql_query(
				'INSERT INTO users (username, hashed_password, ip, auth_provider) VALUES (?, ?, ?, ?)',
				[username, hashed_password, client_ip(req), 'prolific']);
			if( insert_results.affectedRows !== 1 ) return res.sendStatus(500);
			iduser = insert_results.insertId;
			is_new_account = true;
		} else {
			iduser = rows[0].iduser;
		}

		// Same rule as google_login: a code moves them out of the unassigned section,
		// and a new account without one goes into it.
		if( section.idsection != null ) {
			await ensure_section_membership(iduser, section.idsection);
			await remove_from_unassigned(iduser, section.idsection);
		} else if( is_new_account ) {
			await add_new_account_to_unassigned(iduser);
		}

		await user_login(username, '', req, res);

		return res.json({ username, logged_in: true });
	}
	catch (e) {
		log_error(e);
		next(e);
	}
});


// Grab first item from query.
// any = ParsedQs from req.query.code
function to_string_from_possible_array( s: string | string[] | any ): string {
	if( typeof s === 'string') return s;

	if(typeof s.join !== 'undefined') {
		return s[0];
	} else {
		throw new Error('Invalid type in to_string_from_possible_array');
	}
}



const app_users = router;
export {app_users}