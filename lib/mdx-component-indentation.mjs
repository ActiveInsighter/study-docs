import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkMdx);
const containers = new Set(['Step', 'CardStep', 'Tab', 'Callout', 'Card', 'Accordion', 'Solution', 'ExamAnswer', 'ExamExplanation']);
const markdownBlocks = new Set(['heading', 'paragraph', 'list', 'blockquote', 'table', 'math', 'thematicBreak']);

/**
 * MDX accepts indented prose inside components. Once we remove the JSX wrappers,
 * the same margin means an indented code block to a CommonMark reader. Only
 * strip a shared margin from real Markdown children of exported components.
 * Keep intentional code fences, JavaScript expressions and list nesting intact.
 */
export function stripMdxComponentIndentation(body) {
  if (!/^ {4,}\S/mu.test(body) || !/<(?:Step|CardStep|Tab|Callout|Card|Accordion|Solution|ExamAnswer|ExamExplanation)(?=[\s>])/u.test(body)) return body;
  let tree;
  try {
    tree = parser.parse(body);
  } catch {
    // Preserve the existing export behavior for legacy sources the parser rejects.
    return body;
  }
  const lines = body.split('\n');
  let changed = false;

  function hasExpression(node) {
    return node.type === 'mdxTextExpression' || node.type === 'mdxFlowExpression'
      || (node.children?.some(hasExpression) ?? false);
  }

  function visit(node) {
    // A component inside a list or blockquote would still need its Markdown margin.
    if (node.type !== 'root' && node.type !== 'mdxJsxFlowElement') return;
    for (const child of node.children ?? []) {
      if (node.type === 'mdxJsxFlowElement' && containers.has(node.name)
        && markdownBlocks.has(child.type) && child.position?.start.column > 4
        && !hasExpression(child)) {
        const start = child.position.start.line - 1;
        const end = child.position.end.line;
        const block = lines.slice(start, end);
        if (/^ {4,}\S/u.test(block[0] ?? '')) {
          const margin = Math.min(...block.filter((line) => line.trim())
            .map((line) => line.match(/^ */u)[0].length));
          if (margin >= 4) {
            for (let i = start; i < end; i += 1) lines[i] = lines[i].trim() ? lines[i].slice(margin) : '';
            changed = true;
          }
        }
      }
      visit(child);
    }
  }

  visit(tree);
  return changed ? lines.join('\n') : body;
}
