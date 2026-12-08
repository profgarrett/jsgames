/*
	Collapsible sections in page markdown.

	rehype-sanitize strips raw HTML, so an author can't write <details> in a
	reading. Instead they write a fenced block with the `details` language:

		```details
		Read the full chapter as prose

		Any markdown here: paragraphs, **bold**, lists, links, tables.
		```

	The first non-blank line is the clickable summary, and everything after it
	is the body, rendered as markdown by CustomPre in PageCodeBlock.tsx. A
	line of three or more dashes right after the summary is optional and is
	dropped. To put a fenced code block inside the body, open the outer block
	with four backticks (````details) so the inner ``` fences don't close it.

	Kept free of React and of ESM-only packages so that it can be unit-tested
	under `node --test` (see test/pageDetailsBlock.test.cjs).
*/

export interface IDetailsBlock {
	summary: string;
	body: string;
}

export const DEFAULT_DETAILS_SUMMARY = 'Show more';

export const parseDetailsBlock = (text: string): IDetailsBlock => {
	const lines = (text ?? '').replace(/\r\n?/g, '\n').split('\n');

	while (lines.length > 0 && lines[0].trim() === '') lines.shift();

	const summary = (lines.shift() ?? '').trim() || DEFAULT_DETAILS_SUMMARY;

	if (lines.length > 0 && /^\s*-{3,}\s*$/.test(lines[0])) lines.shift();

	const body = lines.join('\n').replace(/^\n+/, '').replace(/\s+$/, '');

	return { summary, body };
};
