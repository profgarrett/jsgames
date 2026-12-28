/**
	A minimal, dependency-free, in-memory rate limiter.

	Not distributed -- counts live in this Node process's memory, so they reset
	on restart and aren't shared across multiple server instances. That's an
	acceptable tradeoff for this app's single-server deployment; if that ever
	changes, swap this for a shared store (e.g. a rate-limit table in MySQL, or
	express-rate-limit backed by Redis) without changing callers' shape.

	Used to blunt scripted abuse of unauthenticated / self-service routes --
	e.g. POST /api/users/prolific_login (anyone can mint an account) and
	POST /api/levels/new_level_by_code/:code (anyone logged in can start an
	unlimited number of attempts) -- where each attempt can drive real cost
	(an AI chat page's OpenAI calls) or just load.
*/

type Bucket = { count: number, resetAt: number };

const buckets: Map<string, Bucket> = new Map();

/**
	Fixed-window check-and-increment.

	@key        Identifies what's being limited, e.g. 'prolific_login:' + ip.
				Callers should namespace their own keys (different routes must
				not share a bucket).
	@max        Maximum allowed calls within the window.
	@window_ms  Window length, in milliseconds.

	@return     true if this call is allowed (and has been counted against the
				window), false if the caller is over the limit for this window.
*/
function rate_limit_check(key: string, max: number, window_ms: number): boolean {
	const now = Date.now();
	const existing = buckets.get(key);

	if (typeof existing === 'undefined' || existing.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + window_ms });
		return true;
	}

	if (existing.count >= max) return false;

	existing.count += 1;
	return true;
}

/*
	Peek without counting. For limits that only count failures (eg logins), check
	this before doing the work, then call rate_limit_record() when an attempt fails.
*/
function rate_limit_is_blocked(key: string, max: number): boolean {
	const existing = buckets.get(key);
	if (typeof existing === 'undefined' || existing.resetAt <= Date.now()) return false;
	return existing.count >= max;
}

// Count one event against a key, starting a new window if needed.
function rate_limit_record(key: string, window_ms: number): void {
	const now = Date.now();
	const existing = buckets.get(key);
	if (typeof existing === 'undefined' || existing.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + window_ms });
	} else {
		existing.count += 1;
	}
}

// Forget a key, eg after a successful login.
function rate_limit_clear(key: string): void {
	buckets.delete(key);
}

/*
	The client's IP, for rate-limit keys and the users.ip column.

	Do NOT read X-Forwarded-For directly. nginx sets it with
	$proxy_add_x_forwarded_for, which APPENDS the real address to whatever the client
	sent, so the leftmost entry is whatever an attacker typed. Keying a limit on it
	gave every forged header a fresh bucket. Express's req.ip, with app.set('trust
	proxy', 1) in app.ts, takes the rightmost entry: the address nginx itself saw.
*/
function client_ip(req: { ip?: string, socket?: { remoteAddress?: string } }): string {
	const ip = req.ip || (req.socket && req.socket.remoteAddress) || '';
	return ip.substring(0, 255);
}

// Occasionally drop expired buckets so this doesn't grow forever under
// sustained traffic. Cheap and approximate is fine -- this is a safety valve,
// not a precise accounting system.
setInterval(() => {
	const now = Date.now();
	buckets.forEach((bucket, key) => {
		if (bucket.resetAt <= now) buckets.delete(key);
	});
}, 10 * 60 * 1000).unref();

export { rate_limit_check, rate_limit_is_blocked, rate_limit_record, rate_limit_clear, client_ip };
