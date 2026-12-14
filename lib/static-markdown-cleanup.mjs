import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { exportQuestionMarkdown, imageMarkdown } from './question-markdown.mjs';
import { getSiteOrigin } from './site-origin.mjs';

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

// Match HTML space entities in prose, accounting for escaped ampersands.
const SPACE_ENTITIES = /(?<!\\)((?:\\\\)*)&(?:nbsp|NonBreakingSpace|ensp|emsp|thinsp|#0*160|#x0*a0);|\u00a0/giu;
const LINK_DEFINITION_PREFIX = /^\[(?:\\[\s\S]|[^\]\\])*\]:/u;

export function createImageUrlResolver(pageUrl) {
  const page = new URL(pageUrl, `${getSiteOrigin()}/`);
  if (!page.pathname.endsWith('/')) page.pathname += '/';

  return (destination) => {
    if (!destination || /^[a-z][a-z\d+.-]*:/iu.test(destination)) return destination;
    try {
      return new URL(destination, page).href;
    } catch {
      return destination;
    }
  };
}

function normalizeTitle(title) {
  return title.replace(SPACE_ENTITIES, '$1 ').replace(/\s+/gu, ' ').trim();
}

function cleanMindMapBlock(block, resolveImage) {
  const opening = /^(`{3,}|~{3,})[ \t]*mindmap[^\r\n]*\r?\n/u.exec(block);
  if (!opening) return block;

  const openingFence = opening[1];
  const closing = /\r?\n {0,3}(`{3,}|~{3,})[ \t]*$/u.exec(block);
  const hasClosingFence = closing?.[1].startsWith(openingFence) && closing.index >= opening[0].length;
  const end = hasClosingFence ? closing.index : block.length;
  const content = block.slice(opening[0].length, end);
  const cleaned = cleanStaticMarkdown(exportQuestionMarkdown(content, { resolveImage }), { resolveImage });
  return opening[0] + cleaned + block.slice(end);
}

export function cleanStaticMarkdown(body, { title, resolveImage }) {
  const tree = parser.parse(body);
  const edits = [];
  const imageReferences = new Set();
  const first = tree.children[0];

  function addEdit(node, replacement) {
    const { start, end } = node.position;
    edits.push({ start: start.offset, end: end.offset, replacement });
  }

  visit(tree, (node) => {
    if (node.type === 'imageReference') imageReferences.add(node.identifier);
  });

  visit(tree, (node) => {
    if (title && node === first && node.type === 'heading' && node.depth === 1
        && node.children.every((child) => child.type === 'text')
        && normalizeTitle(node.children.map((child) => child.value).join('')) === normalizeTitle(title)) {
      addEdit(node, '');
      return 'skip';
    }
    if (node.type === 'text') {
      // GFM autolinks synthesize label nodes without source offsets.
      if (node.position?.start.offset === undefined || node.position?.end.offset === undefined) return;
      const original = body.slice(node.position.start.offset, node.position.end.offset);
      const normalized = original.replace(SPACE_ENTITIES, '$1 ');
      if (normalized !== original) addEdit(node, normalized);
    } else if (node.type === 'image') {
      const src = resolveImage(node.url);
      if (src !== node.url) addEdit(node, imageMarkdown({ src, alt: node.alt, title: node.title }));
    } else if (node.type === 'definition' && imageReferences.delete(node.identifier)) {
      const src = resolveImage(node.url);
      if (src === node.url) return;
      const original = body.slice(node.position.start.offset, node.position.end.offset);
      const prefix = LINK_DEFINITION_PREFIX.exec(original)?.[0];
      const title = node.title === null ? '' : ` "${node.title.replace(/["\\]/gu, '\\$&')}"`;
      if (prefix) addEdit(node, `${prefix} <${src}>${title}`);
    } else if (node.type === 'code' && node.lang === 'mindmap' && node.value.trim()) {
      // Mindmap fences contain authored diagrams with their own Markdown headings and images.
      const original = body.slice(node.position.start.offset, node.position.end.offset);
      const cleaned = cleanMindMapBlock(original, resolveImage);
      if (cleaned !== original) addEdit(node, cleaned);
    }
  });

  // Apply edits from the end so positions in the original Markdown stay valid.
  for (const { start, end, replacement } of edits.sort((left, right) => right.start - left.start)) {
    body = body.slice(0, start) + replacement + body.slice(end);
  }
  return body;
}
