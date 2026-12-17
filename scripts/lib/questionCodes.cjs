/*
	Shared helpers for scripts/stamp-question-codes.cjs and
	scripts/check-question-codes.cjs.

	Both read Practice Questions with the same parser the site uses
	(src/shared/courseContent.ts), loaded through Babel so the TypeScript source
	is the single source of truth.
*/
const fs = require('fs');
const path = require('path');

// Babel 8 ships @babel/register as an ES module: the function is its default export.
(require('@babel/register').default ?? require('@babel/register'))({
	extensions: ['.js', '.jsx', '.ts', '.tsx'],
	ignore: [/node_modules/],
});

const {
	findQuestionLines,
	questionCodePrefix,
	formatQuestionCode,
} = require('../../src/shared/courseContent.ts');

const ROOT = path.resolve(__dirname, '..', '..');
const PAGES_DIR = path.join(ROOT, 'static', 'pages');

// Folders that never hold served course pages (or are gitignored instructor files).
const SKIP_DIRS = new Set(['node_modules', 'solution', 'index_files', '.ipynb_checkpoints']);

// Every .md under static/pages, as paths relative to PAGES_DIR, sorted.
const listMarkdownFiles = (dir = PAGES_DIR, rel = '') => {
	const out = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue;
		const abs = path.join(dir, entry.name);
		const relPath = rel ? `${rel}/${entry.name}` : entry.name;
		if (entry.isDirectory()) out.push(...listMarkdownFiles(abs, relPath));
		else if (entry.isFile() && entry.name.endsWith('.md')) out.push(relPath);
	}
	return out.sort();
};

// "course_ais/ais09-fraud-techniques/index.md" -> "ais09-fraud-techniques"
const prefixForFile = (relPath) => questionCodePrefix(relPath.replace(/\.md$/, ''));

const highestNumber = (codes, prefix) => {
	let max = 0;
	for (const code of codes) {
		if (!code.startsWith(`${prefix}-q`)) continue;
		const n = parseInt(code.slice(prefix.length + 2), 10);
		if (Number.isInteger(n) && n > max) max = n;
	}
	return max;
};

/*
	Append a code to every question line in `markdown` that lacks one. Codes
	continue from the highest number already used with this prefix (in this
	file or in `alsoUsed`), so stamping never reuses a retired number.
	Returns the new markdown and the codes added, in order.
*/
const stampMarkdown = (markdown, prefix, alsoUsed = []) => {
	const lines = markdown.split('\n');
	const questionLines = findQuestionLines(markdown);
	const existing = questionLines.filter((q) => q.code).map((q) => q.code);
	let next = highestNumber([...existing, ...alsoUsed], prefix);
	const added = [];

	for (const q of questionLines) {
		if (q.code || q.badCode !== undefined) continue;
		next += 1;
		const code = formatQuestionCode(prefix, next);
		const raw = lines[q.lineIndex];
		const hasCR = raw.endsWith('\r');
		const body = (hasCR ? raw.slice(0, -1) : raw).replace(/\s+$/, '');
		lines[q.lineIndex] = `${body} {${code}}${hasCR ? '\r' : ''}`;
		added.push({ code, text: q.text });
	}

	return { markdown: lines.join('\n'), added };
};

/*
	Same as stampMarkdown, for a Jupyter notebook's markdown cells. The cells
	are read as one document (a Practice Questions section can span cells),
	stamped, and split back into their cells. Code cells are left alone.
	Returns null when the notebook does not round-trip byte for byte, so a
	notebook is never rewritten in a different format.
*/
const stampNotebook = (json, prefix, alsoUsed = []) => {
	const nb = JSON.parse(json);
	if (JSON.stringify(nb, null, 1) + '\n' !== json) return null;

	const cells = nb.cells || [];
	const map = []; // combined line index -> [cellIndex, lineIndexInCell]
	const combined = [];

	cells.forEach((cell, cellIndex) => {
		if (cell.cell_type !== 'markdown') return;
		const text = Array.isArray(cell.source) ? cell.source.join('') : String(cell.source || '');
		text.split('\n').forEach((line, i) => {
			combined.push(line);
			map.push([cellIndex, i]);
		});
	});

	const { markdown, added } = stampMarkdown(combined.join('\n'), prefix, alsoUsed);
	if (added.length === 0) return { json, added };

	const newLines = markdown.split('\n');
	const perCell = new Map();
	map.forEach(([cellIndex, i], combinedIndex) => {
		if (!perCell.has(cellIndex)) {
			const cell = cells[cellIndex];
			const text = Array.isArray(cell.source) ? cell.source.join('') : String(cell.source || '');
			perCell.set(cellIndex, text.split('\n'));
		}
		perCell.get(cellIndex)[i] = newLines[combinedIndex];
	});

	for (const [cellIndex, lines] of perCell) {
		const text = lines.join('\n');
		// nbformat stores source as lines that keep their trailing newline.
		const parts = text.split(/(?<=\n)/);
		cells[cellIndex].source = Array.isArray(cells[cellIndex].source) ? parts : text;
	}

	return { json: JSON.stringify(nb, null, 1) + '\n', added };
};

module.exports = {
	ROOT,
	PAGES_DIR,
	listMarkdownFiles,
	prefixForFile,
	stampMarkdown,
	stampNotebook,
	findQuestionLines,
};
