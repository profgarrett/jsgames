/*
	Plain-English observations drawn from a /api/admin/semester/report payload.

	Pure (no React) so it can be unit tested and reused by anything that
	renders the report. Every sentence is computed from the payload; nothing
	here guesses at causes.
*/

export interface iInsight {
	kind: 'good' | 'note' | 'watch';
	text: string;
}

export const SETTING_LABELS: Record<string, string> = {
	level1: 'Definitions (flashcards)',
	level2: 'Multiple-choice problems',
	review: 'Weekly reviews',
	practice: 'Chapter practice quizzes',
	live: 'Live in-class quizzes',
	daily: 'Daily review (legacy)',
	old_terms: 'Review: old terms (legacy)',
	new_terms: 'Review: new terms (legacy)',
};

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function hours( secs: number ): number {
	return secs / 3600;
}

export function fmt_int( n: number ): string {
	return Math.round(n).toLocaleString('en-US');
}

export function fmt_hours( secs: number ): string {
	const h = hours(secs);
	return h >= 100 ? fmt_int(h) : h.toFixed(1);
}

export function fmt_pct( x: number | null | undefined, digits: number = 0 ): string {
	if( x === null || x === undefined || !isFinite(x) ) return '—';
	return (x * 100).toFixed(digits) + '%';
}

// Relative change, or null when there is no base to compare against.
export function change( now: number, before: number ): number | null {
	if( !before ) return null;
	return (now - before) / before;
}

export function fmt_change( c: number | null ): string {
	if( c === null ) return 'new';
	const sign = c > 0 ? '+' : c < 0 ? '−' : '±';
	return sign + Math.abs(c * 100).toFixed(0) + '%';
}

export function fmt_hour( h: number ): string {
	const suffix = h < 12 ? 'am' : 'pm';
	const n = h % 12 === 0 ? 12 : h % 12;
	return n + suffix;
}

export function fmt_date( d: string ): string {
	const [y, m, day] = d.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function median( xs: number[] ): number {
	if( xs.length === 0 ) return 0;
	const s = [...xs].sort((a, b) => a - b);
	const mid = Math.floor(s.length / 2);
	return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function build_insights( r: any ): iInsight[] {
	const out: iInsight[] = [];
	if( !r || !r.current ) return out;
	const c = r.current, p = r.prior || {};

	if( c.active_users === 0 ) {
		out.push({ kind: 'watch', text: 'No activity was recorded in this window.' });
		return out;
	}

	// Reach vs last year
	const reach = change(c.active_users, p.active_users);
	if( reach === null ) {
		out.push({ kind: 'note', text: `${fmt_int(c.active_users)} students were active. There is no activity in the same dates last year to compare against.` });
	} else {
		out.push({
			kind: reach >= 0 ? 'good' : 'note',
			text: `${fmt_int(c.active_users)} students were active, ${fmt_change(reach)} vs. the same dates last year (${fmt_int(p.active_users)}).`,
		});
	}

	const time = change(c.active_seconds, p.active_seconds);
	if( time !== null && Math.abs(time) >= 0.1 ) {
		out.push({
			kind: time > 0 ? 'good' : 'note',
			text: `Engaged reading time was ${fmt_hours(c.active_seconds)} hours, ${fmt_change(time)} vs. last year.`,
		});
	}

	const answers = change(c.answers, p.answers);
	if( c.answers > 0 && answers !== null && Math.abs(answers) >= 0.1 ) {
		out.push({
			kind: answers > 0 ? 'good' : 'note',
			text: `Students answered ${fmt_int(c.answers)} practice questions, ${fmt_change(answers)} vs. last year.`,
		});
	}

	// Depth
	const regular = (r.engagement || []).filter((b: any) => b.label === '10–19 days' || b.label === '20+ days')
		.reduce((a: number, b: any) => a + b.users, 0);
	if( c.active_users >= 5 ) {
		out.push({
			kind: 'note',
			text: `${fmt_pct(regular / c.active_users)} of active students used the site on 10 or more days; the typical student was active on ${c.median_active_days} days.`,
		});
	}
	if( c.answer_users > 0 ) {
		out.push({
			kind: 'note',
			text: `${fmt_pct(c.answer_users / c.active_users)} of active students answered practice questions` +
				(c.accuracy !== null ? `, at ${fmt_pct(c.accuracy)} overall accuracy` : '') +
				(c.first_try_accuracy !== null ? ` (${fmt_pct(c.first_try_accuracy)} on first try).` : '.'),
		});
	}

	// Rhythm
	const weekly: any[] = r.weekly || [];
	if( weekly.length >= 4 ) {
		const med = median(weekly.map(w => w.users));
		const peak = weekly.reduce((a, w) => w.users > a.users ? w : a, weekly[0]);
		if( med > 0 && peak.users > 0 ) {
			out.push({
				kind: 'note',
				text: `Activity peaked the week of ${fmt_date(peak.week)} with ${fmt_int(peak.users)} active students (${(peak.users / med).toFixed(1)}× a typical week).`,
			});
		}
		// Between the first week and the last busy week, so finals and the post-term tail don't count as breaks.
		const inner = weekly.slice(1).filter(w => !r.active_end || w.week <= r.active_end);
		const dips = inner.filter(w => med > 0 && w.users < med * 0.4);
		if( dips.length > 0 ) {
			out.push({
				kind: 'note',
				text: `Quiet week${dips.length > 1 ? 's' : ''}: ${dips.map(w => fmt_date(w.week)).join(', ')} (under 40% of a typical week; likely breaks).`,
			});
		}
	}

	const grid: number[][] = r.heatmap || [];
	let best = { d: -1, h: -1, v: 0 };
	grid.forEach((row, d) => row.forEach((v, h) => { if( v > best.v ) best = { d, h, v }; }));
	if( best.d >= 0 ) {
		const late = grid.reduce((a, row) => a + row.slice(21).reduce((x, y) => x + y, 0) + row.slice(0, 2).reduce((x, y) => x + y, 0), 0);
		const total = grid.reduce((a, row) => a + row.reduce((x, y) => x + y, 0), 0);
		out.push({
			kind: 'note',
			text: `The busiest hour was ${DAY_NAMES[best.d]} at ${fmt_hour(best.h)}` +
				(total > 0 ? `; ${fmt_pct(late / total)} of activity fell between 9pm and 2am.` : '.'),
		});
	}

	// Content
	const courses: any[] = (r.courses || []).filter((x: any) => x.views > 0 || x.answers > 0);
	const chapters = courses.flatMap((x: any) => x.chapters.map((ch: any) => ({ ...ch, course_title: x.title })))
		.filter((ch: any) => ch.folder !== '(course home)');
	const top = [...chapters].sort((a, b) => b.secs - a.secs)[0];
	if( top && top.secs > 0 ) {
		out.push({ kind: 'note', text: `Most-read chapter: “${top.title}” (${top.course_title}), ${fmt_hours(top.secs)} hours by ${fmt_int(top.users)} students.` });
	}
	for( const x of courses ) {
		const unread = x.chapters.filter((ch: any) => ch.in_catalog && ch.views === 0 && ch.answers === 0);
		if( unread.length > 0 && x.users >= 5 ) {
			const names = unread.slice(0, 4).map((ch: any) => `“${ch.title}”`).join(', ');
			out.push({
				kind: 'watch',
				text: `${x.title}: ${unread.length} chapter${unread.length > 1 ? 's were' : ' was'} never opened (${names}${unread.length > 4 ? ', …' : ''}).`,
			});
		}
	}
	const hard = chapters.filter((ch: any) => ch.answers >= 50 && ch.first_try_accuracy !== null)
		.sort((a: any, b: any) => a.first_try_accuracy - b.first_try_accuracy)[0];
	if( hard && hard.first_try_accuracy < 0.6 ) {
		out.push({ kind: 'watch', text: `Hardest practice material: “${hard.title}”, ${fmt_pct(hard.first_try_accuracy)} first-try accuracy over ${fmt_int(hard.answers)} answers.` });
	}

	// Sections and students
	const sections: any[] = (r.sections || []).filter((s: any) => s.enrolled >= 5);
	if( sections.length > 0 ) {
		const total_enrolled = sections.reduce((a, s) => a + s.enrolled, 0);
		const total_active = sections.reduce((a, s) => a + s.active, 0);
		out.push({
			kind: total_active / total_enrolled >= 0.8 ? 'good' : 'note',
			text: `${fmt_pct(total_active / total_enrolled)} of enrolled students across ${sections.length} section${sections.length > 1 ? 's' : ''} used the site (${fmt_int(total_active)} of ${fmt_int(total_enrolled)}).`,
		});
		const never = sections.reduce((a, s) => a + s.never_active, 0);
		if( never > 0 ) out.push({ kind: 'watch', text: `${fmt_int(never)} enrolled student${never > 1 ? 's' : ''} never used the site in this window.` });
	}
	const faded = (r.students || []).filter((s: any) => s.faded).length;
	if( faded > 0 ) {
		out.push({ kind: 'watch', text: `${fmt_int(faded)} student${faded > 1 ? 's were' : ' was'} active on several days but stopped more than 3 weeks before their section's last busy week.` });
	}
	if( c.new_users > 0 && c.new_users < c.active_users ) {
		out.push({ kind: 'note', text: `${fmt_int(c.new_users)} accounts were used for the first time this term; ${fmt_int(c.returning_from_last_year)} students were also active in the same window last year.` });
	}

	return out;
}
