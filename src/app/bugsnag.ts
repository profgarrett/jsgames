/*
	BugSnag error reporting for the browser.

	Imported first thing in index.jsx, so it starts before the app renders. Only starts
	in a production build (webpack.production.config.js bakes in __BUGSNAG_REACT_API_KEY__
	from secret.distribution.js) and never on localhost / 127.0.0.1. Otherwise everything
	here is inert and BugsnagErrorBoundary is null, so index.jsx falls back to the plain
	ErrorBoundary.

	appVersion is the build stamp from the bundle name (main.<YYYYMMDD-HHMMSS>.<hash>.js).
	deploy.sh uploads the source maps under the same version, and the server reports
	with it too (see src/server/bugsnag.ts).

	Privacy: no user identity is set (usernames are student emails); BugSnag's own
	anonymous device id is enough to count how many people hit an error. Console
	breadcrumbs are off, since console output can include usernames. Passwords, tokens,
	cookies and the password-reset code are redacted from everything sent.
*/
import React from 'react';
import Bugsnag from '@bugsnag/js';
import BugsnagPluginReact from '@bugsnag/plugin-react';

declare const __BUGSNAG_REACT_API_KEY__: string;
declare const __BUILD_DT__: string;

const API_KEY: string = typeof __BUGSNAG_REACT_API_KEY__ !== 'undefined' ? __BUGSNAG_REACT_API_KEY__ : '';
const APP_VERSION: string | undefined = typeof __BUILD_DT__ !== 'undefined' ? __BUILD_DT__ : undefined;

const host = window.location.hostname;
const IS_LOCAL = host === 'localhost' || host === '127.0.0.1';

const REDACTED_KEYS: (string | RegExp)[] = [
	/pass/i, /token/i, /secret/i, /cookie/i, /authorization/i, /api_?key/i, 'username', 'email',
];

// /password/?passwordreset=<code> carried a live reset code in the URL. The reset
// flow is gone (2026-12), but old emailed links may still be opened, so keep redacting.
const scrub_url = (s: string): string =>
	s.replace(/([?&])(passwordreset)=[^&#\s"']*/gi, '$1$2=[REDACTED]');

export const bugsnagEnabled: boolean = API_KEY.length > 0 && !IS_LOCAL;

if (bugsnagEnabled) {
	Bugsnag.start({
		apiKey: API_KEY,
		appVersion: APP_VERSION,
		releaseStage: 'production',
		enabledReleaseStages: [ 'production' ],
		plugins: [ new BugsnagPluginReact() ],
		redactedKeys: REDACTED_KEYS,
		enabledBreadcrumbTypes: [ 'navigation', 'request', 'user', 'error', 'state', 'process', 'manual' ],
		onError: (event) => {
			if (event.request && typeof event.request.url === 'string') {
				event.request.url = scrub_url(event.request.url);
			}
			for (const crumb of event.breadcrumbs) {
				for (const key of Object.keys(crumb.metadata || {})) {
					const v = crumb.metadata[key];
					if (typeof v === 'string') crumb.metadata[key] = scrub_url(v);
				}
			}
		},
	});
}

// The plugin's error boundary reports render crashes (with the component stack) and
// shows FallbackComponent. Null when BugSnag is off.
export const BugsnagErrorBoundary: any = bugsnagEnabled
	? Bugsnag.getPlugin('react')?.createErrorBoundary(React) ?? null
	: null;
