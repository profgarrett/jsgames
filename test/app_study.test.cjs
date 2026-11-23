// Route-level tests for /api/study (src/server/app_study.ts), with the
// database replaced by a small in-memory fake. Checks the wiring: who may see
// what, that answers are judged on the server, and that each answer reaches
// both the answer log and the review schedule.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const express = require('express');

const mysql = require('../src/server/mysql.ts');

const db = { answers: [], states: new Map(), users: { student1: 7, teacher: 8, other: 9 } };

mysql.run_mysql_query = async (sql, params = []) => {
	const s = sql.replace(/\s+/g, ' ');
	if (s.startsWith('SELECT iduser FROM users WHERE username')) {
		const id = db.users[params[0]];
		return id ? [{ iduser: id }] : [];
	}
	if (s.startsWith('INSERT INTO study_answers')) {
		db.answers.push(params);
		return { insertId: db.answers.length };
	}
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
	if (s.includes('SELECT 1 FROM users_sections teacher')) {
		return params[0] === 8 && params[1] === 7 ? [{ 1: 1 }] : [];
	}
	if (s.startsWith('SELECT username, nickname FROM users')) {
		return [{ username: 'student1', nickname: 'Stu' }];
	}
	// linked courses, refreshed terms, page views, weekly reviews: nothing yet.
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

describe('/api/study', () => {
	test('lists the courses', async () => {
		const { status, body } = await get('/courses');
		assert.strictEqual(status, 200);
		assert.deepStrictEqual(body.courses.map((c) => c.course), ['course_ais', 'course_dv', 'course_model']);
		assert.strictEqual(body.default, 'course_ais');
	});

	test('serves a definitions level for a chapter, in a set', async () => {
		const { status, body } = await get('/session?course=course_ais&kind=level1&chapter=ais09-fraud-techniques');
		assert.strictEqual(status, 200);
		assert.strictEqual(body.questions.length, 25);
		assert.strictEqual(body.remaining, body.total - 25);
		const q = body.questions[0];
		assert.ok(q.item_id.startsWith('term:ais09-fraud-techniques:'));
		assert.ok(q.options.includes(q.answer));
	});

	test('rejects unknown courses, kinds and chapters', async () => {
		assert.strictEqual((await get('/session?course=nope&kind=daily')).status, 400);
		assert.strictEqual((await get('/session?course=course_ais&kind=quiz')).status, 400);
		assert.strictEqual((await get('/session?course=course_ais&kind=level2&chapter=nope')).status, 400);
	});

	test('judges an answer on the server and updates the log and the schedule', async () => {
		const item = getStudyIndex().items.get('ais09-fraud-techniques-q001');
		const right = await post('/answer', { item_id: item.id, setting: 'level2', response: item.answers[0], first_try: true });
		assert.deepStrictEqual(right.body, { correct: true });

		const wrong = await post('/answer', { item_id: item.id, setting: 'level2', response: item.answers[1], first_try: false });
		assert.deepStrictEqual(wrong.body, { correct: false });

		assert.strictEqual(db.answers.length, 2);
		assert.strictEqual(db.answers[0][0], 7); // iduser from the session, not the request
		assert.strictEqual(db.answers[0][4], 'level2');
		assert.strictEqual(db.answers[1][8], 0); // first_try false

		const state = db.states.get(`7|${item.id}`);
		assert.strictEqual(state.correct_count, 1);
		assert.strictEqual(state.miss_count, 1);
		assert.strictEqual(state.first_correct, 1);
	});

	test('weekly term reviews are stamped with their week', async () => {
		const item = getStudyIndex().items.get('term:ais09-fraud-techniques:adware');
		await post('/answer', { item_id: item.id, setting: 'new_terms', response: item.term, direction: 'term' });
		const row = db.answers[db.answers.length - 1];
		assert.match(row[5], /^\d{4}-\d{2}-\d{2}$/);
	});

	test('refuses unknown items and settings', async () => {
		assert.strictEqual((await post('/answer', { item_id: 'nope', setting: 'daily', response: 'x' })).status, 400);
		assert.strictEqual((await post('/answer', { item_id: 'ais09-fraud-techniques-q001', setting: 'graded', response: 'x' })).status, 400);
	});

	test('the dashboard reflects logged answers', async () => {
		const { status, body } = await get('/dashboard?course=course_ais');
		assert.strictEqual(status, 200);
		const ais09 = body.chapters.find((c) => c.folder === 'ais09-fraud-techniques');
		assert.strictEqual(ais09.questions.done, 1);
		assert.strictEqual(ais09.questions.firstTryCorrect, 1);
		assert.strictEqual(ais09.definitions.done, 1);
		assert.strictEqual(body.student, null);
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
