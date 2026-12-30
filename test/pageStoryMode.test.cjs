// Tests for src/app/pages/pageStoryMode.ts: the page-wide Illustrated / Text only
// switch for ```illustrated scene blocks.

const { test, describe } = require('node:test');
const assert = require('node:assert');

const {
	parseStoryMode,
	hasIllustratedBlocks,
	getStoryMode,
	setStoryMode,
	subscribeStoryMode,
	DEFAULT_STORY_MODE,
	parseIllustratedBlock,
	plainAltText,
} = require('../src/app/pages/pageStoryMode.ts');

describe('parseStoryMode', () => {
	test('reads the text mode', () => {
		assert.strictEqual(parseStoryMode('text'), 'text');
	});

	test('anything else is the illustrated default', () => {
		assert.strictEqual(DEFAULT_STORY_MODE, 'illustrated');
		for (const value of ['illustrated', null, undefined, '', 'Text', 'comic']) {
			assert.strictEqual(parseStoryMode(value), 'illustrated');
		}
	});
});

describe('hasIllustratedBlocks', () => {
	test('finds a backtick or tilde fence tagged illustrated', () => {
		assert.strictEqual(hasIllustratedBlocks('Text\n\n```illustrated\n![a](b.jpg)\n```\n'), true);
		assert.strictEqual(hasIllustratedBlocks('~~~~illustrated\n![a](b.jpg)\n~~~~'), true);
		assert.strictEqual(hasIllustratedBlocks('   ```illustrated  \nx\n```'), true);
	});

	test('ignores other fences and inline mentions', () => {
		assert.strictEqual(hasIllustratedBlocks('```python\nx = 1\n```'), false);
		assert.strictEqual(hasIllustratedBlocks('The `illustrated` block is optional.'), false);
		assert.strictEqual(hasIllustratedBlocks('```illustrated-extra\nx\n```'), false);
		assert.strictEqual(hasIllustratedBlocks('    ```illustrated\nindented code\n```'), false);
		assert.strictEqual(hasIllustratedBlocks(undefined), false);
	});
});

describe('story mode store', () => {
	test('starts illustrated without stored storage, and notifies subscribers on change', () => {
		assert.strictEqual(getStoryMode(), 'illustrated');
		let calls = 0;
		const unsubscribe = subscribeStoryMode(() => { calls += 1; });
		setStoryMode('text');
		assert.strictEqual(getStoryMode(), 'text');
		assert.strictEqual(calls, 1);
		unsubscribe();
		setStoryMode('illustrated');
		assert.strictEqual(calls, 1);
		assert.strictEqual(getStoryMode(), 'illustrated');
	});
});

describe('parseIllustratedBlock', () => {
	test('reads one image with quoted dialogue', () => {
		const images = parseIllustratedBlock('!["You made it," Donna said.](/static/pages/x/img/02.jpg)\n');
		assert.deepStrictEqual(images, [{ alt: '"You made it," Donna said.', src: '/static/pages/x/img/02.jpg' }]);
	});

	test('folds line breaks in a multi-line alt', () => {
		const images = parseIllustratedBlock('![\n"Everything\'s in there," Donna said.\nSecond line.\n](img/10.jpg)');
		assert.strictEqual(images[0].alt, '"Everything\'s in there," Donna said. Second line.');
	});

	test('keeps code, emphasis, parentheses and balanced brackets in the alt', () => {
		const images = parseIllustratedBlock('![He said *analyst*. `Copy of v2 (1).xlsx` and [notes].](img/a.jpg)');
		assert.deepStrictEqual(images, [{ alt: 'He said *analyst*. `Copy of v2 (1).xlsx` and [notes].', src: 'img/a.jpg' }]);
	});

	test('reads several images in order and ignores other text', () => {
		const images = parseIllustratedBlock('intro\n![One](a.jpg)\n\n![Two](b.jpg "title")\n');
		assert.deepStrictEqual(images.map((i) => [i.alt, i.src]), [['One', 'a.jpg'], ['Two', 'b.jpg']]);
	});

	test('skips a malformed image', () => {
		assert.deepStrictEqual(parseIllustratedBlock('![no path] and ![ok](c.jpg)'), [{ alt: 'ok', src: 'c.jpg' }]);
		assert.deepStrictEqual(parseIllustratedBlock(undefined), []);
	});
});

describe('plainAltText', () => {
	test('drops emphasis and code marks but keeps underscores', () => {
		assert.strictEqual(plainAltText('He said *analyst*. `rentals_2023_final_REAL.xlsx`'), 'He said analyst. rentals_2023_final_REAL.xlsx');
	});
});
