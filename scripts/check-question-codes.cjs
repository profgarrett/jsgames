#!/usr/bin/env node
/*
	Build guard: every Practice Question must carry a valid, unique code.

	The study system keys each question's history by its code (see
	src/shared/courseContent.ts), so a question without one cannot be tracked.
	This exits non-zero -- stopping ./build.sh -- and lists every problem:

	- a question with no {code}
	- a {…} at the end of a question line that is not a valid code
	- the same code used twice anywhere in static/pages

	Fix missing codes with:  node scripts/stamp-question-codes.cjs
*/
const fs = require('fs');
const path = require('path');
const { PAGES_DIR, listMarkdownFiles, findQuestionLines } = require('./lib/questionCodes.cjs');

const checkQuestionCodes = () => {
	const problems = [];
	const seen = new Map(); // code -> first location
	let total = 0;

	for (const rel of listMarkdownFiles()) {
		const markdown = fs.readFileSync(path.join(PAGES_DIR, rel), 'utf8');
		for (const q of findQuestionLines(markdown)) {
			total += 1;
			const where = `${rel}:${q.lineIndex + 1}`;
			if (q.badCode !== undefined) {
				problems.push(`${where}: "{${q.badCode}}" is not a valid question code`);
			} else if (!q.code) {
				problems.push(`${where}: question has no code: ${q.text.slice(0, 70)}`);
			} else if (seen.has(q.code)) {
				problems.push(`${where}: code ${q.code} is already used at ${seen.get(q.code)}`);
			} else {
				seen.set(q.code, where);
			}
		}
	}

	return { total, problems };
};

if (require.main === module) {
	const { total, problems } = checkQuestionCodes();
	if (problems.length > 0) {
		console.error(`ERROR: ${problems.length} practice question code problem(s):`);
		for (const p of problems) console.error(`  ${p}`);
		console.error('Add missing codes with: node scripts/stamp-question-codes.cjs');
		process.exit(1);
	}
	console.log(`Question codes OK (${total} questions).`);
}

module.exports = { checkQuestionCodes };
