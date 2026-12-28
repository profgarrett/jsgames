/*
	Runs from <head> in src/app/index.html, before the page renders.

	This lives in a file, not inline in index.html, so the Content-Security-Policy
	(dreamhost_config/nginx/books.profgarrett.com/settings.conf) can forbid inline
	scripts and inline event handlers (onload="...") entirely.
*/
(function () {
	// Local dev tabs get a red favicon (instead of the green production one) so they're
	// easy to tell apart from a deployed site at a glance.
	var devHosts = ['localhost', '127.0.0.1', '::1'];
	if (devHosts.indexOf(window.location.hostname) !== -1) {
		document.querySelectorAll('link[rel="icon"]').forEach(function (link) {
			if (link.href.indexOf('favicon.ico') !== -1) link.href = '/static/favicon-dev.ico';
			else if (link.href.indexOf('favicon.svg') !== -1) link.href = '/static/favicon-dev.svg';
		});
	}

	// Bootstrap CSS is preloaded (as="style") so it does not block first paint, then
	// switched to a real stylesheet. This used to be an inline onload="" handler on the
	// <link>, which the CSP blocks. The preload request is already in flight, so the
	// switch reuses it rather than downloading again.
	document.querySelectorAll('link[rel="preload"][as="style"][data-swap]').forEach(function (link) {
		link.rel = 'stylesheet';
	});
})();
