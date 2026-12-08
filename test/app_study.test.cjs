// Route-level tests for /api/study (src/server/app_study.ts), with the
// database replaced by a small in-memory fake. Checks the wiring: who may see
// what, that answers are judged on the server, that each answer reaches the
// answer log and the per-item state, and that levels and reviews move
// chapter marks (see src/shared/studyMarks.ts).
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const express = require('express');

const mysql = require('../src/server/mysql.ts');
const { ADMIN_USERNAME } = require('../src/server/secret.js');

const db = {
	answers: [], states: new Map(), marks: new Map(), reviews: [], reviewItems: [],
	users: { student1: 7, teacher: 8, other: 9, [ADMIN_USERNAME]: 10 },
};

// "YYYY-MM-DD HH:MM:SS" minus whole days.
const minusDays = (at, days) => (at === null || at === undefined ? at
	: new Date(new Date(String(at).replace(' ', 'T') + 'Z').getTime() - days * 86400000).toISOString().slice(0, 19).replace(' ', ' ').replace('T', ' '));
const markKey = (iduser, course, chapter, element) => `${iduser}|${course}|${chapter}|${element}`;

mysql.run_mysql_query = async (sql, params = []) => {
	const s = sql.replace(/\s+/g, ' ').trim();
	// Checked first: its subqueries look like other reads below.
	if (s.includes('AS newest FROM')) {
		const iduser = params[0];
		const dates = [
			...db.answers.filter((a) => a.iduser === iduser).map((a) => a.at),
			...[...db.marks.values()].filter((m) => m.iduser === iduser).flatMap((m) => [m.completed_at, m.pass_started_at]),
			...db.reviews.filter((r) => r.iduser === iduser).map((r) => r.created_at),
		].filter(Boolean).sort();
		return [{ newest: dates.length > 0 ? dates[dates.length - 1] : null }];
	}
	if (s.startsWith('SELECT iduser FROM users WHERE username')) {
		const id = db.users[params[0]];
		return id ? [{ iduser: id }] : [];
	}

	// Answer log
	if (s.startsWith('INSERT INTO study_answers')) {
		const [iduser, item_id, course, chapter, setting, idreview, response, correct, first_try, at] = params;
		db.answers.push({ idanswer: db.answers.length + 1, iduser, item_id, course, chapter, setting, idreview, response, correct, first_try, at, params });
		return { insertId: db.answers.length };
	}
	if (s.includes('MAX(answer_datetime)')) {
		const [iduser, course, chapter] = params;
		const last = new Map();
		for (const a of db.answers) {
			if (a.iduser !== iduser || a.course !== course || !['level1', 'level2'].includes(a.setting) || a.correct !== 1) continue;
			if (chapter && a.chapter !== chapter) continue;
			if (!last.has(a.item_id) || a.at > last.get(a.item_id)) last.set(a.item_id, a.at);
		}
		return Array.from(last.entries()).map(([item_id, at]) => ({ item_id, at }));
	}
	if (s.startsWith('SELECT idanswer, item_id, correct, first_try')) {
		const [iduser, course] = params;
		return db.answers.filter((a) => a.iduser === iduser && a.course === course && a.first_try === 1
			&& ['level1', 'level2', 'review'].includes(a.setting));
	}
	if (s.startsWith('SELECT DISTINCT item_id FROM study_answers WHERE idreview = ?')) {
		const [idreview, iduser] = params;
		return db.answers.filter((a) => a.idreview === idreview && a.iduser === iduser && a.correct === 1).map((a) => ({ item_id: a.item_id }));
	}
	if (s.startsWith('SELECT iduser, course, chapter, setting, item_id, correct')) {
		return db.answers.filter((a) => ['level1', 'level2'].includes(a.setting) && (params.length === 0 || a.iduser === params[0]))
			.slice().sort((x, y) => (x.iduser - y.iduser) || (x.at < y.at ? -1 : x.at > y.at ? 1 : x.idanswer - y.idanswer));
	}
	if (s.startsWith('UPDATE study_answers SET answer_datetime = DATE_SUB')) {
		const [days, iduser] = params;
		let n = 0;
		for (const a of db.answers) if (a.iduser === iduser) { a.at = minusDays(a.at, days); n += 1; }
		return { affectedRows: n };
	}

	// Per-item state
	if (s.includes('FROM study_item_states WHERE iduser = ? AND item_id = ?')) {
		const row = db.states.get(`${params[0]}|${params[1]}`);
		return row ? [row] : [];
	}
	if (s.startsWith('INSERT INTO study_item_states')) {
		const [iduser, item_id, course, chapter, step, due_day, miss_count, correct_count, answer_count, first_correct] = params;
		db.states.set(`${iduser}|${item_id}`, { iduser, item_id, course, chapter, step, due_day, miss_count, correct_count, answer_count, first_correct });
		return {};
	}
	if (s.includes('FROM study_item_states WHERE iduser = ? AND course = ?')) {
		return Array.from(db.states.values()).filter((r) => r.iduser === params[0] && r.course === params[1]);
	}
	if (s.startsWith('UPDATE study_item_states SET')) {
		return { affectedRows: Array.from(db.states.values()).filter((r) => r.iduser === params[3]).length };
	}

	// Marks
	if (s.includes('FROM study_marks WHERE iduser = ? AND course = ? AND chapter = ? AND element = ?')) {
		const row = db.marks.get(markKey(...params));
		return row ? [row] : [];
	}
	if (s.includes('FROM study_marks WHERE iduser = ? AND course = ?')) {
		return Array.from(db.marks.values()).filter((m) => m.iduser === params[0] && m.course === params[1]);
	}
	if (s.startsWith('INSERT INTO study_marks') && s.includes('VALUES ?')) {
		for (const [iduser, course, chapter, element, completed_at, pass_started_at] of params[0]) {
			const key = markKey(iduser, course, chapter, element);
			const old = db.marks.get(key);
			const keep = old && old.completed_at && (!completed_at || old.completed_at > completed_at);
			db.marks.set(key, { iduser, course, chapter, element, completed_at: keep ? old.completed_at : completed_at, pass_started_at });
		}
		return {};
	}
	if (s.startsWith('INSERT INTO study_marks')) {
		const [iduser, course, chapter, element, completed_at, pass_started_at] = params;
		db.marks.set(markKey(iduser, course, chapter, element), { iduser, course, chapter, element, completed_at, pass_started_at });
		return {};
	}
	if (s.startsWith('UPDATE study_marks SET completed_at = ? WHERE')) {
		const [at, iduser, course, chapter, element, created] = params;
		const mark = db.marks.get(markKey(iduser, course, chapter, element));
		if (!mark || (mark.completed_at && mark.completed_at >= created)) return { affectedRows: 0 };
		mark.completed_at = at;
		return { affectedRows: 1 };
	}
	if (s.startsWith('UPDATE study_marks SET completed_at = DATE_SUB')) {
		const [days, , iduser] = params;
		let n = 0;
		for (const m of db.marks.values()) {
			if (m.iduser !== iduser) continue;
			m.completed_at = minusDays(m.completed_at, days);
			m.pass_started_at = minusDays(m.pass_started_at, days);
			n += 1;
		}
		return { affectedRows: n };
	}

	// Reviews
	if (s.startsWith('INSERT INTO study_reviews')) {
		const [iduser, course, created_at] = params;
		db.reviews.push({ idreview: db.reviews.length + 1, iduser, course, created_at });
		return { insertId: db.reviews.length };
	}
	if (s.startsWith('INSERT INTO study_review_items')) {
		for (const [idreview, item_id, chapter, element] of params[0]) db.reviewItems.push({ idreview, item_id, chapter, element });
		return {};
	}
	if (s.includes('FROM study_reviews WHERE idreview = ? AND iduser = ?')) {
		return db.reviews.filter((r) => r.idreview === params[0] && r.iduser === params[1]);
	}
	if (s.startsWith('SELECT item_id, chapter, element FROM study_review_items')) {
		return db.reviewItems.filter((r) => r.idreview === params[0]);
	}
	if (s.startsWith('UPDATE study_reviews SET created_at = DATE_SUB')) {
		const [days, iduser] = params;
		let n = 0;
		for (const r of db.reviews) if (r.iduser === iduser) { r.created_at = minusDays(r.created_at, days); n += 1; }
		return { affectedRows: n };
	}

	// People
	if (s.includes('SELECT 1 FROM users_sections teacher')) {
		return params[0] === 8 && params[1] === 7 ? [{ 1: 1 }] : [];
	}
	if (s.startsWith('SELECT username, nickname FROM users')) {
		return [{ username: 'student1', nickname: 'Stu' }];
	}
	// linked courses, page views: nothing yet.
	return [];
};

const { app_study } = require('../src/server/app_study.ts');
const { getStudyIndex } = require('../src/server/studyIndex.ts');

let server;
let base;
let username = 'student1';

before(async () => {
	const app = express();
	app.use(express.json());
	app.use((req, res, next) => { req.session = { username }; next(); });
	app.use('/api/study', app_study);
	await new Promise((resolve) => { server = app.listen(0, resolve); });
	base = `http://127.0.0.1:${server.address().port}/api/study`;
});

after(() => server.close());

const get = async (path) => {
	const r = await fetch(base + path);
	return { status: r.status, body: await r.json().catch(() => null) };
};
const post = async (path, body) => {
	const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
	return { status: r.status, body: await r.json().catch(() => null) };
};

// The AIS chapter with the fewest practice questions, to finish a level quickly.
const smallChapter = () => getStudyIndex().courses.get('course_ais').chapters
	.filter((c) => c.questionIds.length > 0)
	.sort((a, b) => a.questionIds.length - b.questionIds.length)[0];
const rightAnswer = (id) => getStudyIndex().items.get(id).answers[0];
const chapterRow = (dashboard, folder) => dashboard.chapters.find((c) => c.folder === folder);

describe('/api/study', () => {
	test('lists the courses', async () => {
		const { status, body } = await get('/courses');
		assert.strictEqual(status, 200);
		assert.deepStrictEqual(body.courses.map((c) => c.course), ['course_ais', 'course_dv', 'course_model']);
		assert.strictEqual(body.default, 'course_ais');
	});

	test('serves a whole definitions level at once', async () => {
		const chapter = getStudyIndex().courses.get('course_ais').chapters.find((c) => c.folder === 'ais09-fraud-techniques');
		const { status, body } = await get('/session?course=course_ais&kind=level1&chapter=ais09-fraud-techniques');
		assert.strictEqual(status, 200);
		assert.strictEqual(body.questions.length, chapter.termIds.length);
		assert.strictEqual(body.total, chapter.termIds.length);
		assert.strictEqual(body.mark, 'none');
		const q = body.questions[0];
		assert.ok(q.item_id.startsWith('term:ais09-fraud-techniques:'));
		assert.ok(q.options.includes(q.answer));
	});

	test('rejects unknown courses, kinds and chapters', async () => {
		assert.strictEqual((await get('/session?course=nope&kind=level1&chapter=ais09-fraud-techniques')).status, 400);
		assert.strictEqual((await get('/session?course=course_ais&kind=daily')).status, 400);
		assert.strictEqual((await get('/session?course=course_ais&kind=level2&chapter=nope')).status, 400);
	});

	test('judges an answer on the server and updates the log and the per-item state', async () => {
		const item = getStudyIndex().items.get('ais09-fraud-techniques-q001');
		const right = await post('/answer', { item_id: item.id, setting: 'level2', response: item.answers[0], first_try: true });
		assert.strictEqual(right.body.correct, true);
		assert.strictEqual(right.body.elementDone, null);

		const wrong = await post('/answer', { item_id: item.id, setting: 'level2', response: item.answers[1], first_try: false });
		assert.strictEqual(wrong.body.correct, false);

		assert.strictEqual(db.answers.length, 2);
		assert.strictEqual(db.answers[0].iduser, 7); // from the session, not the request
		assert.strictEqual(db.answers[0].setting, 'level2');
		assert.strictEqual(db.answers[1].first_try, 0);

		const state = db.states.get(`7|${item.id}`);
		assert.strictEqual(state.correct_count, 1);
		assert.strictEqual(state.miss_count, 1);
		assert.strictEqual(state.first_correct, 1);

		// The first level answer started a pass.
		const mark = db.marks.get(markKey(7, 'course_ais', 'ais09-fraud-techniques', 'questions'));
		assert.ok(mark.pass_started_at);
		assert.strictEqual(mark.completed_at, null);
	});

	test('refuses unknown items and settings, and the old weekly reviews', async () => {
		assert.strictEqual((await post('/answer', { item_id: 'nope', setting: 'level1', response: 'x' })).status, 400);
		assert.strictEqual((await post('/answer', { item_id: 'ais09-fraud-techniques-q001', setting: 'graded', response: 'x' })).status, 400);
		assert.strictEqual((await post('/answer', { item_id: 'ais09-fraud-techniques-q001', setting: 'daily', response: 'x' })).status, 400);
	});

	test('answering every item of a level correctly finishes it: green', async () => {
		const chapter = smallChapter();
		const session = (await get(`/session?course=course_ais&kind=level2&chapter=${chapter.folder}`)).body;
		assert.strictEqual(session.questions.length, chapter.questionIds.length);

		let done = null;
		for (const q of session.questions) {
			assert.strictEqual(done, null, 'not finished before the last item');
			done = (await post('/answer', { item_id: q.item_id, setting: 'level2', response: rightAnswer(q.item_id) })).body.elementDone;
		}
		assert.deepStrictEqual(done, { chapter: chapter.folder, title: chapter.title, element: 'questions', label: 'Multiple choice' });

		const dashboard = (await get('/dashboard?course=course_ais')).body;
		assert.strictEqual(chapterRow(dashboard, chapter.folder).questions.mark, 'green');
		assert.strictEqual(dashboard.reviewCount, 0);
	});

	test('the dashboard reflects logged answers', async () => {
		const { status, body } = await get('/dashboard?course=course_ais');
		assert.strictEqual(status, 200);
		const ais09 = chapterRow(body, 'ais09-fraud-techniques');
		assert.strictEqual(ais09.questions.mark, 'none');
		assert.strictEqual(ais09.questions.done, 1);
		assert.strictEqual(ais09.questions.answered, 1);
		assert.strictEqual(ais09.questions.firstTryCorrect, 1);
		assert.strictEqual(body.student, null);
		assert.strictEqual(body.weeks, undefined);
	});

	test('instructors may drill down only into their own students', async () => {
		username = 'teacher';
		const allowed = await get('/dashboard?course=course_ais&iduser=7');
		assert.strictEqual(allowed.status, 200);
		assert.strictEqual(allowed.body.student.nickname, 'Stu');

		username = 'other';
		assert.strictEqual((await get('/dashboard?course=course_ais&iduser=7')).status, 403);
		username = 'student1';
	});
});

describe('/api/study reviews and moving history', () => {
	const chapter = () => smallChapter();

	test('only the admin may move history back or forward', async () => {
		username = 'student1';
		assert.strictEqual((await post('/admin/shift-history', { days: 1 })).status, 401);
		assert.strictEqual((await post('/admin/shift-history', { days: -1 })).status, 401);
		username = ADMIN_USERNAME;
		assert.strictEqual((await post('/admin/shift-history', { days: 0 })).status, 400);
		assert.strictEqual((await post('/admin/shift-history', { days: 'x' })).status, 400);
		assert.strictEqual((await post('/admin/shift-history', { days: 61 })).status, 400);
		assert.strictEqual((await post('/admin/shift-history', { days: -61 })).status, 400);
		assert.strictEqual((await post('/admin/shift-history', { days: 1.5 })).status, 400);
		username = 'student1';
	});

	test('green, a week later light green: review 5 items, back to green; two weeks later red with 10 plus the miss', async () => {
		username = ADMIN_USERNAME;
		const c = chapter();
		const session = (await get(`/session?course=course_ais&kind=level2&chapter=${c.folder}`)).body;
		for (const q of session.questions) await post('/answer', { item_id: q.item_id, setting: 'level2', response: rightAnswer(q.item_id) });

		const studentAnswersBefore = db.answers.filter((a) => a.iduser === 7).map((a) => a.at);
		const moved = await post('/admin/shift-history', { days: 7 });
		assert.strictEqual(moved.status, 200);
		assert.strictEqual(moved.body.answers, session.questions.length);
		assert.strictEqual(moved.body.marks, 1);
		assert.deepStrictEqual(db.answers.filter((a) => a.iduser === 7).map((a) => a.at), studentAnswersBefore, 'other users untouched');

		let dashboard = (await get('/dashboard?course=course_ais')).body;
		assert.strictEqual(chapterRow(dashboard, c.folder).questions.mark, 'light');
		assert.strictEqual(dashboard.reviewCount, 1);
		assert.strictEqual(dashboard.nextStep.kind, 'review');

		const options = (await get('/review/options?course=course_ais')).body.options;
		assert.deepStrictEqual(options.map((o) => [o.folder, o.element, o.mark]), [[c.folder, 'questions', 'light']]);
		assert.strictEqual(options[0].items, Math.min(5, c.questionIds.length));

		const review = (await post('/review', { course: 'course_ais', elements: [{ chapter: c.folder, element: 'questions' }] })).body;
		assert.strictEqual(review.groups.length, 1);
		const group = review.groups[0];
		assert.strictEqual(group.title, c.title);
		assert.strictEqual(group.label, 'Multiple choice');
		assert.strictEqual(group.questions.length, options[0].items);

		// One miss first: not green until every item has been answered correctly.
		const first = group.questions[0];
		const wrongAnswer = getStudyIndex().items.get(first.item_id).answers[1];
		const miss = await post('/answer', { item_id: first.item_id, setting: 'review', response: wrongAnswer, idreview: review.idreview });
		assert.strictEqual(miss.body.correct, false);

		let done = null;
		for (const q of group.questions) {
			assert.strictEqual(done, null);
			done = (await post('/answer', { item_id: q.item_id, setting: 'review', response: rightAnswer(q.item_id), idreview: review.idreview, first_try: q !== first })).body.elementDone;
		}
		assert.strictEqual(done.chapter, c.folder);
		assert.strictEqual(done.element, 'questions');

		dashboard = (await get('/dashboard?course=course_ais')).body;
		assert.strictEqual(chapterRow(dashboard, c.folder).questions.mark, 'green');
		assert.strictEqual(dashboard.reviewCount, 0);

		// The miss is remembered for next time.
		await post('/admin/shift-history', { days: 14 });
		const later = (await get('/review/options?course=course_ais')).body.options[0];
		assert.strictEqual(later.mark, 'red');
		assert.strictEqual(later.missed, 1, 'the retry in the same review does not clear the miss');
		assert.strictEqual(later.items, Math.min(10, c.questionIds.length - 1) + 1);
		username = 'student1';
	});

	test('three weeks after its last finish an element is black: no review, the whole level again', async () => {
		username = ADMIN_USERNAME;
		const c = chapter();
		let options = (await get('/review/options?course=course_ais')).body.options;
		assert.strictEqual(options[0].mark, 'red');

		await post('/admin/shift-history', { days: 7 });
		const dashboard = (await get('/dashboard?course=course_ais')).body;
		assert.strictEqual(chapterRow(dashboard, c.folder).questions.mark, 'expired');
		options = (await get('/review/options?course=course_ais')).body.options;
		assert.strictEqual(options.length, 0);
		assert.strictEqual((await post('/review', { course: 'course_ais', elements: [{ chapter: c.folder, element: 'questions' }] })).status, 400);

		// Black means the whole level again.
		const session = (await get(`/session?course=course_ais&kind=level2&chapter=${c.folder}`)).body;
		assert.strictEqual(session.questions.length, c.questionIds.length);
		assert.strictEqual(session.practiceAll, false);
		username = 'student1';
	});

	test('moving history forward undoes moving it back, but never past now', async () => {
		username = ADMIN_USERNAME;
		const c = chapter();
		const mark = async () => chapterRow((await get('/dashboard?course=course_ais')).body, c.folder).questions.mark;
		const adminDates = () => [
			...db.answers.filter((a) => a.iduser === 10).map((a) => a.at),
			...[...db.marks.values()].filter((m) => m.iduser === 10).map((m) => m.completed_at),
		];
		// The earlier tests left the review finish 21 days back.
		assert.strictEqual(await mark(), 'expired');

		let moved = await post('/admin/shift-history', { days: -7 });
		assert.strictEqual(moved.status, 200);
		assert.strictEqual(moved.body.error, undefined);
		assert.strictEqual(moved.body.days, -7);
		assert.strictEqual(await mark(), 'red');

		moved = await post('/admin/shift-history', { days: -14 });
		assert.strictEqual(moved.body.days, -14);
		assert.strictEqual(await mark(), 'green');

		// The review answers are now today's again: any further forward would put them in the future.
		const before = adminDates();
		const refused = await post('/admin/shift-history', { days: -1 });
		assert.match(refused.body.error, /^Can't move forward 1 day: your newest study activity is from today/);
		assert.deepStrictEqual(adminDates(), before, 'nothing moved');

		// Other users' rows never move, either way.
		const studentDates = db.answers.filter((a) => a.iduser === 7).map((a) => a.at);
		await post('/admin/shift-history', { days: 21 });
		assert.deepStrictEqual(db.answers.filter((a) => a.iduser === 7).map((a) => a.at), studentDates);

		// Back where the earlier tests left it, for the ones after.
		assert.strictEqual(await mark(), 'expired');
		username = 'student1';
	});

	test('review answers must belong to one of your own reviews', async () => {
		username = 'student1';
		const review = db.reviews.find((r) => r.iduser === 10);
		const item = db.reviewItems.find((r) => r.idreview === review.idreview).item_id;
		assert.strictEqual((await post('/answer', { item_id: item, setting: 'review', response: rightAnswer(item), idreview: review.idreview })).status, 400);
		assert.strictEqual((await post('/answer', { item_id: item, setting: 'review', response: rightAnswer(item) })).status, 400);
	});

	test('marks can be rebuilt from the level answers', async () => {
		username = ADMIN_USERNAME;
		const c = chapter();
		const before = db.marks.get(markKey(7, 'course_ais', c.folder, 'questions')).completed_at;
		db.marks.clear();
		const result = await post('/admin/rebuild-marks', {});
		assert.strictEqual(result.status, 200);
		assert.ok(result.body.marks >= 2);
		assert.strictEqual(db.marks.get(markKey(7, 'course_ais', c.folder, 'questions')).completed_at, before);
		assert.ok(db.marks.get(markKey(7, 'course_ais', 'ais09-fraud-techniques', 'questions')).pass_started_at, 'unfinished pass kept');
		username = 'student1';
		assert.strictEqual((await post('/admin/rebuild-marks', {})).status, 401);
	});
});
