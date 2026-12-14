import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';
import { renderAndroidMarkdown, renderStaticMarkdown } from '../lib/markdown-export.mjs';
import { stripMdxComponentIndentation } from '../lib/mdx-component-indentation.mjs';

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

describe('Markdown inside MDX components', () => {
  it('keeps a nested list and math while dedenting prose in both exporters', async () => {
    const mdx = [
      '<Tabs items={["解法"]}>', '  <Tab value="解法">', '', '    <Steps>', '      <Step>', '',
      '        ### 算出结果', '', '        展开 $x^2$，再分类。', '',
      '        - 正数', '          - 检查边界', '', '        $$', '        x^2=1', '        $$', '',
      '      </Step>', '    </Steps>', '', '  </Tab>', '</Tabs>',
    ].join('\n');
    for (const text of [
      renderAndroidMarkdown(mdx, { title: '验证' }),
      await renderStaticMarkdown(mdx, { title: '验证', url: '/docs/example' }),
    ]) {
      expect(text).toContain('\n### 算出结果\n');
      expect(text).toContain('\n展开 $x^2$，再分类。\n');
      expect(text).toContain('\n- 正数\n  - 检查边界\n');
      expect(text).toContain('\n$$\nx^2=1\n$$\n');
    }
  });

  it('does not dedent fenced examples or JSX expressions', () => {
    const mdx = [
      '<Callout>', '', '    正文应该顶格。', '', '~~~js', '    console.log("keep");',
      '~~~', '', '    {someValue}', '', '</Callout>',
    ].join('\n');
    expect(stripMdxComponentIndentation(mdx)).toBe(mdx.replace('    正文应该顶格。', '正文应该顶格。'));
  });

  it('renders the reported first-order equation steps and the full comparison table', async () => {
    const file = 'math/pre-exam-summary/advanced-math/05-微分方程/01-一阶微分方程.mdx';
    const source = readFileSync(join(process.cwd(), 'content/docs', file), 'utf8');
    const opts = { title: '一阶微分方程', url: '/docs/' + file.slice(0, -4), sourcePath: file };
    const android = renderAndroidMarkdown(source, opts);
    const plain = await renderStaticMarkdown(source, opts);
    const steps = [...android.matchAll(/^:::step\n\n([\s\S]+?)\n\n:::\s*$/gm)]
      .map((match) => parser.parse(match[1]).children);
    expect(steps.map((nodes) => nodes.map((n) => n.type))).toEqual(
      Array.from({ length: 4 }, () => ['heading', 'paragraph']),
    );
    for (const exported of [android, plain]) {
      const table = exported.match(/^\| 类型[^\n]+\n\| [- |]+\n\| 齐次线性方程[^\n]+\n\| 齐次型方程[^\n]+$/m)?.[0];
      expect(table).toBeDefined();
      const [node] = parser.parse(table ?? '').children;
      expect(node?.type === 'table' && node.children.length).toBe(3);
    }
  });
});
