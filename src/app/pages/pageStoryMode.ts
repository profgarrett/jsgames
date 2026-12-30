/*
	Illustrated scenes in page markdown, with a page-wide "Read as" switch.

	The Hart Outdoors chapters in course_dv are written as scenes of plain
	narrative, with some moments told in a fenced block tagged `illustrated`
	holding one (or more) images. The alt text of each image is part of the
	story, written as prose (narration and dialogue); the image shows that same
	moment, with the dialogue drawn into it as speech balloons:

		Narrative paragraphs. These always show.

		```illustrated
		!["You made it," Donna said. "Coffee's on the left."](img/02_donna_welcomes_jess.jpg)
		```

	The reader picks "Illustrated" (each block shows its picture) or "Text
	only" (each block shows its alt text as an ordinary paragraph, so the
	chapter reads as prose; also for screen readers). A picture that fails to
	load, such as one not drawn yet, shows its alt text instead, so a chapter
	reads in full before its art exists. PageView shows the switch once, at the
	top, on any page with an illustrated block, and the choice is remembered
	for every page.

	Kept free of React so that it can be unit-tested under `node --test`
	(see test/pageStoryMode.test.cjs). PageCodeBlock.tsx reads the mode with
	useSyncExternalStore(subscribeStoryMode, getStoryMode).
*/

export type StoryMode = 'illustrated' | 'text';

export const STORY_MODE_KEY = 'page-story-mode';

export const DEFAULT_STORY_MODE: StoryMode = 'illustrated';

/* Any stored value other than 'text' means the default (illustrated). */
export const parseStoryMode = (value: string | null | undefined): StoryMode => (value === 'text' ? 'text' : DEFAULT_STORY_MODE);

/* True if the markdown has at least one ```illustrated (or ~~~illustrated) fenced block. */
export const hasIllustratedBlocks = (markdown: string | null | undefined): boolean =>
	/^ {0,3}(`{3,}|~{3,})illustrated[ \t]*$/m.test(markdown ?? '');

const readStored = (): string | null => {
	try {
		return typeof window === 'undefined' ? null : window.localStorage.getItem(STORY_MODE_KEY);
	} catch {
		return null;   // storage can be disabled or unavailable
	}
};

const writeStored = (mode: StoryMode): void => {
	try {
		if (typeof window !== 'undefined') window.localStorage.setItem(STORY_MODE_KEY, mode);
	} catch {
		// Not remembering the choice is fine.
	}
};

let current: StoryMode | null = null;
const listeners = new Set<() => void>();

export const getStoryMode = (): StoryMode => {
	if (current === null) current = parseStoryMode(readStored());
	return current;
};

export const setStoryMode = (mode: StoryMode): void => {
	current = mode;
	writeStored(mode);
	listeners.forEach((listener) => listener());
};

export const subscribeStoryMode = (listener: () => void): (() => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

export interface IStoryImage {
	alt: string;   // markdown; line breaks folded to spaces
	src: string;
}

/*
	The images in an illustrated block, in order: each ![alt](src). The alt
	may span lines and hold quotes, `code`, *emphasis* and balanced [brackets].
*/
export const parseIllustratedBlock = (text: string | null | undefined): IStoryImage[] => {
	const s = (text ?? '').replace(/\r\n?/g, '\n');
	const images: IStoryImage[] = [];
	let start = s.indexOf('![');

	while (start !== -1) {
		let depth = 1;
		let j = start + 2;
		for (; j < s.length && depth > 0; j++) {
			if (s[j] === '\\') j++;
			else if (s[j] === '[') depth++;
			else if (s[j] === ']') depth--;
		}
		const close = depth === 0 && s[j] === '(' ? s.indexOf(')', j) : -1;
		if (close === -1) {
			start = s.indexOf('![', start + 2);
			continue;
		}
		images.push({
			alt: s.slice(start + 2, j - 1).replace(/\s*\n\s*/g, ' ').trim(),
			src: s.slice(j + 1, close).trim().split(/\s+/)[0],
		});
		start = s.indexOf('![', close + 1);
	}

	return images;
};

/* Alt markdown as plain text for the <img alt> a screen reader reads: drops * and ` marks. */
export const plainAltText = (alt: string): string => alt.replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
