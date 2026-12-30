import React, { ReactElement, ReactNode, createContext, isValidElement, useContext, useState, useSyncExternalStore } from 'react';
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/prism-light';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import r from 'react-syntax-highlighter/dist/esm/languages/prism/r';
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql';
import oneLight from 'react-syntax-highlighter/dist/esm/styles/prism/one-light';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';

import './PageCodeBlock.css';

import { HunterConfidenceWidget } from './HunterConfidenceWidget';
import { parseDetailsBlock } from './pageDetailsBlock';
import {
	DEFAULT_STORY_MODE, getStoryMode, IStoryImage, parseIllustratedBlock, plainAltText, setStoryMode, StoryMode, subscribeStoryMode,
} from './pageStoryMode';

/*
	Syntax highlighting for fenced code blocks in page markdown.

	Only the languages used in the readings are registered, since the full
	react-syntax-highlighter build pulls in ~200 grammars and refractor's
	entire language set. Adding a language means adding two lines here.

	Aliases are registered against the same grammar so that an author can
	write ```sh or ```py without the block silently falling back to plain
	text.
*/
const LANGUAGES: Record<string, unknown> = {
	bash,
	javascript,
	json,
	python,
	r,
	sql,
};

const ALIASES: Record<string, string> = {
	js: 'javascript',
	jsonc: 'json',
	console: 'bash',
	py: 'python',
	sh: 'bash',
	shell: 'bash',
	postgres: 'sql',
	mysql: 'sql',
};

Object.entries(LANGUAGES).forEach(([name, grammar]) => {
	SyntaxHighlighter.registerLanguage(name, grammar);
});

Object.entries(ALIASES).forEach(([alias, target]) => {
	SyntaxHighlighter.registerLanguage(alias, LANGUAGES[target]);
});

const isSupportedLanguage = (language: string): boolean =>
	Object.prototype.hasOwnProperty.call(LANGUAGES, language) ||
	Object.prototype.hasOwnProperty.call(ALIASES, language);

/*
	Pull the plain text out of the <code> element react-markdown hands us.

	The child is normally a single string, but rehype can split it when the
	fence contains characters that get their own text nodes, so walk the tree
	rather than assuming String(children) is enough.
*/
const getCodeText = (node: ReactNode): string => {
	if (typeof node === 'string' || typeof node === 'number') return String(node);
	if (Array.isArray(node)) return node.map(getCodeText).join('');
	if (isValidElement(node)) {
		return getCodeText((node.props as { children?: ReactNode }).children);
	}
	return '';
};

/*
	rehype-sanitize only keeps classNames on <code> that match /^language-./,
	so this is the one attribute an author can influence from markdown.
*/
const getLanguage = (className?: string): string => {
	const match = /language-([\w-]+)/.exec(className || '');
	return match ? match[1].toLowerCase() : '';
};

interface ICodeElementProps {
	className?: string;
	children?: ReactNode;
}

const CopyButton = ({ code }: { code: string }): ReactElement => {
	const [copied, setCopied] = useState(false);

	const onCopy = (): void => {
		// navigator.clipboard is undefined on http:// origins other than
		// localhost, so failure here is expected in some dev setups.
		if (!navigator.clipboard) return;

		navigator.clipboard.writeText(code).then(
			() => {
				setCopied(true);
				window.setTimeout(() => setCopied(false), 1500);
			},
			() => setCopied(false),
		);
	};

	return (
		<button type='button' className='markdown-code-copy' onClick={onCopy}>
			{copied ? 'Copied' : 'Copy'}
		</button>
	);
};

/*
	Fenced code blocks whose language tag isn't really a language: an author
	writes ```widget-name to embed one of these interactive components in a
	reading instead of a syntax-highlighted block. This is the one place a
	page's raw markdown can reach a live React widget, since rehype-sanitize
	strips raw <script>/<input> tags before they ever reach the DOM (see
	PageView.tsx) -- a hand-typed <script> in markdown never runs, but a
	fenced block with a `language-*` className survives sanitizing (see
	getLanguage below), so that's the hook this uses instead.

	Add an entry here, plus the matching fenced-block language in the
	reading's markdown, to add another one.
*/
const WIDGETS: Record<string, React.FC> = {
	'widget-hunter-confidence': HunterConfidenceWidget,
};

/*
	A ```details fenced block, rendered as a collapsible <details> section.

	rehype-sanitize strips raw <details> tags from page markdown, so this is
	how an author adds a click-to-expand section (for example, the full prose
	chapter under a Hart Outdoors comic). The first line of the block is the
	summary and the rest is markdown; see pageDetailsBlock.ts for the format.
	Fenced code inside the body still goes through CustomPre.
*/
const DetailsBlock = ({ text }: { text: string }): ReactElement => {
	const { summary, body } = parseDetailsBlock(text);

	return (
		<details className='markdown-details'>
			<summary className='markdown-details-summary'>{summary}</summary>
			<div className='markdown-details-body'>
				<ReactMarkdown
					remarkPlugins={[remarkGfm]}
					rehypePlugins={[rehypeSanitize]}
					components={{ pre: CustomPre, code: CustomCode }}
				>
					{body}
				</ReactMarkdown>
			</div>
		</details>
	);
};

/*
	The markdown components of the page being rendered (images with their
	figure card and full-screen view, links, tables...). PageView provides
	them so that an ```illustrated block renders its images exactly like the
	rest of the page; without a provider, only code blocks are customized.
*/
export const PageMarkdownComponents = createContext<Components | null>(null);

/* The page-wide Illustrated / Text only choice (see pageStoryMode.ts). */
export const useStoryMode = (): StoryMode =>
	useSyncExternalStore(subscribeStoryMode, getStoryMode, () => DEFAULT_STORY_MODE);

const STORY_MODES: { mode: StoryMode; label: string }[] = [
	{ mode: 'illustrated', label: 'Illustrated' },
	{ mode: 'text', label: 'Text only' },
];

/*
	The "Read as" switch. PageView renders it once, at the top of any page with
	an ```illustrated block; it controls every such block on the page.
*/
export const StoryModeSwitch = (): ReactElement => {
	const mode = useStoryMode();

	return (
		<div className='story-mode-switch' role='group' aria-label='Choose how to read this page'>
			<span className='story-mode-switch-label' aria-hidden='true'>Read as</span>
			{STORY_MODES.map((option) => (
				<button
					key={option.mode}
					type='button'
					className='story-mode-option'
					aria-pressed={mode === option.mode}
					onClick={() => setStoryMode(option.mode)}
				>
					{option.label}
				</button>
			))}
		</div>
	);
};

/* Alt texts rendered as ordinary paragraphs: the Text only form of an illustrated block. */
const StoryText = ({ alts, components }: { alts: string[]; components: Components }): ReactElement => (
	<ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} components={components}>
		{alts.join('\n\n')}
	</ReactMarkdown>
);

/* One picture, through the page's own image component (figure card, full-screen view). Falls back to its text. */
const StoryImage = ({ image, components }: { image: IStoryImage; components: Components }): ReactElement => {
	const [failed, setFailed] = useState(false);
	const Img = components.img as React.ComponentType<React.ImgHTMLAttributes<HTMLImageElement>> | undefined;

	if (failed || !Img) return <StoryText alts={[image.alt]} components={components} />;

	return <Img src={image.src} alt={plainAltText(image.alt)} loading='lazy' onError={() => setFailed(true)} />;
};

/*
	A ```illustrated fenced block: one moment of the story told as a picture.
	Each image's alt text is that moment in prose (narration and dialogue). In
	Illustrated mode the block shows the pictures, whose speech balloons carry
	the dialogue; in Text only mode it shows the alt texts as paragraphs. A
	picture that fails to load shows its text. See pageStoryMode.ts.
*/
const IllustratedBlock = ({ text }: { text: string }): ReactElement => {
	const mode = useStoryMode();
	const components = useContext(PageMarkdownComponents) ?? { pre: CustomPre, code: CustomCode };
	const images = parseIllustratedBlock(text);

	if (images.length === 0) return <StoryText alts={[text]} components={components} />;

	if (mode === 'text') return <StoryText alts={images.map((image) => image.alt)} components={components} />;

	return (
		<div className='story-illustrated'>
			{images.map((image, index) => (
				<StoryImage key={`${index}-${image.src}`} image={image} components={components} />
			))}
		</div>
	);
};

/*
	Markdown component for a fenced code block.

	Registered as the `pre` renderer rather than `code`: react-markdown v9
	dropped the `inline` prop, and going through `pre` is the remaining
	reliable way to tell a fenced block from inline `code`, since inline code
	is never wrapped in a <pre>.
*/
export const CustomPre: React.FC<{ children?: ReactNode; node?: unknown }> = ({ children }) => {
	const child = React.Children.toArray(children)[0];
	const props: ICodeElementProps = isValidElement(child) ? (child.props as ICodeElementProps) : {};

	const language = getLanguage(props.className);

	if (language === 'details') return <DetailsBlock text={getCodeText(props.children)} />;
	if (language === 'illustrated') return <IllustratedBlock text={getCodeText(props.children)} />;

	const Widget = WIDGETS[language];
	if (Widget) return <Widget />;

	// Fences trail a newline that Prism would render as a blank final row.
	const code = getCodeText(props.children).replace(/\n$/, '');

	return (
		<div className='markdown-code' data-language={language || undefined}>
			<div className='markdown-code-header'>
				<span className='markdown-code-language'>{language || 'text'}</span>
				<CopyButton code={code} />
			</div>
			<SyntaxHighlighter
				// An unregistered name makes react-syntax-highlighter log a
				// warning on every render, so pass nothing instead.
				language={isSupportedLanguage(language) ? language : undefined}
				style={oneLight}
				PreTag='div'
				className='markdown-code-body'
			>
				{code}
			</SyntaxHighlighter>
		</div>
	);
};

/*
	Markdown component for inline `code`.

	Fenced blocks reach CustomPre above and render their own <code>, so this
	only needs to style the inline case.
*/
export const CustomCode: React.FC<ICodeElementProps & { node?: unknown }> = ({
	className,
	children,
	// react-markdown passes the hast node to every custom component; it must
	// not be spread onto the DOM element. Same pattern as PageView.tsx.
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	node: _node,
	...props
}) => (
	<code className={['markdown-inline-code', className].filter(Boolean).join(' ')} {...props}>
		{children}
	</code>
);

export default CustomPre;
