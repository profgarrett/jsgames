#!/usr/bin/env node
/*
	Write a stable code onto every Practice Question that does not have one.

		1. Which describes the difference between hacking and social engineering? {ais09-fraud-techniques-q001}

	The code is what the study system (answer log, review schedule) keys a
	question by, so a question can be reworded without losing its history.
	Codes are never renumbered: new questions continue from the highest number
	already used in that lesson. The code is hidden from students (the parser in
	src/shared/courseContent.ts strips it from the prompt).

	Notebook pages: when a lesson has index.ipynb next to index.md, the notebook
	is the source of truth (scripts/build-notebook-pages.sh regenerates the
	.md), so its markdown cells are stamped too, with the same codes.

	Usage:
		node scripts/stamp-question-codes.cjs           # stamp
		node scripts/stamp-question-codes.cjs --dry-run # list what would change
*/
const fs = require('fs');
const path = require('path');
const { PAGES_DIR, listMarkdownFiles, prefixForFile, stampMarkdown, stampNotebook, findQuestionLines } = require('./lib/questionCodes.cjs');

const DRY_RUN = process.argv.includes('--dry-run');

let filesChanged = 0;
let codesAdded = 0;
const problems = [];

for (const rel of listMarkdownFiles()) {
	const mdPath = path.join(PAGES_DIR, rel);
	const markdown = fs.readFileSync(mdPath, 'utf8');
	if (findQuestionLines(markdown).length === 0) continue;

	const prefix = prefixForFile(rel);
	const nbPath = mdPath.replace(/\.md$/, '.ipynb');
	const hasNotebook = fs.existsSync(nbPath);

	// Codes already used in either copy, so neither reuses the other's numbers.
	const nbJson = hasNotebook ? fs.readFileSync(nbPath, 'utf8') : null;
	const usedInNotebook = [];
	if (nbJson) {
		for (const cell of JSON.parse(nbJson).cells || []) {
			if (cell.cell_type !== 'markdown') continue;
			const text = Array.isArray(cell.source) ? cell.source.join('') : String(cell.source || '');
			for (const m of text.matchAll(/\{([a-z0-9][a-z0-9_-]*-q\d{3,})\}/gi)) usedInNotebook.push(m[1].toLowerCase());
		}
	}

	const mdResult = stampMarkdown(markdown, prefix, usedInNotebook);

	let nbResult = null;
	if (nbJson) {
		const usedInMarkdown = findQuestionLines(markdown).filter((q) => q.code).map((q) => q.code);
		nbResult = stampNotebook(nbJson, prefix, usedInMarkdown);
		if (nbResult === null) {
			problems.push(`${rel.replace(/\.md$/, '.ipynb')}: notebook is not in standard nbformat layout; stamp its questions by hand.`);
		} else {
			const a = mdResult.added.map((x) => `${x.code} ${x.text}`).join('\n');
			const b = nbResult.added.map((x) => `${x.code} ${x.text}`).join('\n');
			if (a !== b) problems.push(`${rel}: the .md and .ipynb questions differ; re-run scripts/build-notebook-pages.sh, then stamp again.`);
		}
	}

	const changed = mdResult.added.length > 0 || (nbResult && nbResult.added.length > 0);
	if (!changed) continue;

	filesChanged += 1;
	codesAdded += mdResult.added.length;
	console.log(`${rel}: ${mdResult.added.length} code(s)${nbResult && nbResult.added.length ? ` (+ ${nbResult.added.length} in index.ipynb)` : ''}`);

	if (!DRY_RUN) {
		fs.writeFileSync(mdPath, mdResult.markdown);
		if (nbResult && nbResult.added.length > 0) fs.writeFileSync(nbPath, nbResult.json);
	}
}

console.log(`${DRY_RUN ? 'Would add' : 'Added'} ${codesAdded} code(s) across ${filesChanged} page(s).`);
for (const p of problems) console.error(`WARNING: ${p}`);
if (problems.length > 0) process.exitCode = 1;
