import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { remarkMdxMermaid } from 'fumadocs-core/mdx-plugins';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import { describe, expect, it } from 'vitest';
import { renderAndroidMarkdown, renderStaticMarkdown, splitFrontmatter } from '../lib/markdown-export.mjs';

const parser = unified().use(remarkParse);

function wrappedMermaid(source: string) {
  const lines: number[] = [];
  visit(parser.parse(source), 'code', (node) => {
    // Explicit Markdown fences in tutorials intentionally demonstrate the syntax.
    if (node.lang && !['text', 'plaintext'].includes(node.lang.toLowerCase())) return;
    if (/^(?:\s*\n)*[ \t]*(?:`{3,}|~{3,})mermaid[ \t\n]/iu.test(node.value + '\n')) {
      lines.push(node.position?.start.line ?? 0);
    }
  });
  return lines;
}

describe('Mermaid fence formatting', () => {
  it('detects accidentally wrapped charts without flagging authored chart examples', () => {
    const chart = ['```mermaid', 'flowchart TD', 'A --> B', '```'].join('\n');
    expect(wrappedMermaid(['````', chart, '````'].join('\n'))).toEqual([1]);
    expect(wrappedMermaid(['````md', chart, '````'].join('\n'))).toEqual([]);
    expect(wrappedMermaid(chart)).toEqual([]);
  });

  it('finds no wrapped Mermaid charts across Study Docs content', () => {
    const root = join(process.cwd(), 'content');
    const problems: string[] = [];
    for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.mdx?$/u.test(file)) continue;
      const { body } = splitFrontmatter(readFileSync(join(root, file), 'utf8'));
      if (!/(?:`{4,}|~{4,})/u.test(body) || !/(?:`{3,}|~{3,})mermaid/iu.test(body)) continue;
      for (const line of wrappedMermaid(body)) problems.push(`${file}:${line}`);
    }
    expect(problems).toEqual([]);
  });

  it('keeps the double-integral decision labels attached to their nodes', () => {
    const file = join(process.cwd(), 'content/docs/math/pre-exam-summary/advanced-math/09-多元函数积分学/01-二重积分.mdx');
    const charts: string[] = [];
    visit(parser.parse(splitFrontmatter(readFileSync(file, 'utf8')).body), 'code', (node) => {
      if (node.lang === 'mermaid' && node.value.includes('看到二重积分')) charts.push(node.value);
    });
    expect(charts).toHaveLength(1);
    expect(charts[0]).toContain('D{"是否有绝对值或分段函数"}');
    expect(charts[0]).toContain('F{"哪种坐标计算最简单"}');
  });

  it('recognizes the reported chart in the web pipeline and both Markdown exports', async () => {
    const dir = 'math/pre-exam-summary/probability/02-随机变量及其分布';
    const file = `${dir}/04-随机变量函数的分布.mdx`;
    const title = '随机变量函数的分布';
    const raw = readFileSync(join(process.cwd(), 'content/docs', file), 'utf8');
    const subsection = splitFrontmatter(raw).body.split('### 方法选择总原则')[1]?.split('\n## ')[0] ?? '';
    const graph = /求随机变量函数的分布/u;
    const web = unified().use(remarkParse).use(remarkMdxMermaid);
    const tree = await web.run(web.parse(subsection));
    expect(tree.children.some((node) => node.type === 'mdxJsxFlowElement' && node.name === 'Mermaid')).toBe(true);

    const options = { title, url: '/docs/' + file.replace(/\.mdx$/u, ''), sourcePath: file };
    const exports = [renderAndroidMarkdown(raw, options), await renderStaticMarkdown(raw, options)];
    for (const text of exports) {
      const codes: string[] = [];
      visit(parser.parse(text), 'code', (node) => {
        if (node.lang === 'mermaid' && graph.test(node.value)) codes.push(node.value);
      });
      expect(codes).toHaveLength(1);
      expect(wrappedMermaid(text)).toEqual([]);
    }
  });
});
