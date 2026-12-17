/*
	BugSnag error reporting for the node server.

	Started once from app.ts (start_bugsnag) and fed by the two places every server error
	already passes through:
	  - log_error() in network.ts, which routes call from their catch blocks
	  - the final express error middleware in app.ts, which adds the request (method, path)

	Deliberately NOT using @bugsnag/plugin-express or BugSnag's own uncaught-exception
	handling: app.ts already has one error middleware and one uncaughtException handler,
	and letting BugSnag hook in as well would report each error twice and change how the
	process exits. report_error() marks each error it sends, so an error that passes
	through both log_error and the middleware is reported once.

	Only runs in production (DEBUG false) with BUGSNAG_NODE_API_KEY set in secret.js
	(build.sh copies secret.distribution.js over it). Local development never reports.

	Privacy: no user identity is attached (the session's username is a student email).
	redactedKeys strips anything that looks like a password, token, cookie or reset code
	from request data and metadata, and request URLs are sent without their query string.
*/
import Bugsnag from '@bugsnag/js';
import * as secret from './secret.js';

import type { Request } from 'express';

const REDACTED_KEYS: (string | RegExp)[] = [
	/pass/i,           // password, passwordreset, ADMIN_OVER_PASSWORD, ...
	/token/i,
	/secret/i,
	/cookie/i,
	/authorization/i,
	/api_?key/i,
	'username',        // a student email
	'email',
];

let started = false;

const REPORTED = Symbol('bugsnag_reported');

function start_bugsnag(appVersion: string | null): void {
	const s: any = secret;
	const key: string = typeof s.BUGSNAG_NODE_API_KEY === 'string' ? s.BUGSNAG_NODE_API_KEY : '';

	if (s.DEBUG || key.length === 0 || started) return;

	Bugsnag.start({
		apiKey: key,
		appType: 'node',
		appVersion: appVersion ?? undefined,
		releaseStage: 'production',
		enabledReleaseStages: [ 'production' ],
		redactedKeys: REDACTED_KEYS,
		// app.ts handles uncaught exceptions itself (log, then exit for pm2 to restart)
		// and reports them through report_error, so BugSnag must not hook them too.
		enabledErrorTypes: { unhandledExceptions: false, unhandledRejections: false },
		autoTrackSessions: false,
	});
	started = true;
}

/*
	Send one error to BugSnag. Safe to call with anything, any number of times.

	@param err   the thrown value. Non-Error values are ignored: log_error is also used
	             for plain diagnostic objects, which are not crashes.
	@param req   the express request, when there is one, for method and path
	@param done  called once BugSnag has delivered (or immediately if nothing is sent),
	             so the uncaughtException handler can wait before exiting
*/
function report_error(err: any, req?: Request, done?: () => void): void {
	// Always asynchronous, so a caller can run more code (eg log_error) before `done`
	// fires, even when nothing is sent.
	const finish = () => { if (done) setImmediate(done); };

	if (!started || !(err instanceof Error) || (err as any)[REPORTED]) return finish();

	try {
		Object.defineProperty(err, REPORTED, { value: true });
	} catch {
		// Frozen error object: report it anyway, at worst twice.
	}

	try {
		Bugsnag.notify(err, (event) => {
			const e: any = err;

			// Fields our own errors carry (see serialize_error_for_log in network.ts).
			event.addMetadata('error', {
				code: e.code,
				error_code: e.error_code,
				sqlMessage: e.sqlMessage,
				cause: e.cause ? String(e.cause.message ?? e.cause) : undefined,
			});

			if (req) {
				event.request = {
					httpMethod: req.method,
					url: req.originalUrl.split('?')[0],
				};
				event.context = req.method + ' ' + (req.route?.path ? req.baseUrl + req.route.path : req.originalUrl.split('?')[0]);
			}
		}, () => finish());
	} catch {
		finish();
	}
}

export { start_bugsnag, report_error };
