import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkMdx from 'remark-mdx';
import { visit } from 'unist-util-visit';
import { renderAndroidMarkdown, renderStaticMarkdown, splitFrontmatter } from '../lib/markdown-export.mjs';

const prefix = 'content/docs/408';
const collections = ['choice-analysis', 'essay-analysis'];
const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const sourceParser = unified().use(remarkParse).use(remarkGfm).use(remarkMath).use(remarkMdx);
const io = '408/essay-analysis/operating_system/05-io-management';

describe('408 analysis mobile formatting', () => {
  it('does not leave LaTeX commands in prose or use native-incompatible Mermaid state shapes', () => {
    const issues: string[] = [];
    for (const folder of collections) {
      const root = join(process.cwd(), prefix, folder);
      for (const path of readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(p => /\.mdx?$/u.test(p))) {
        const { body } = splitFrontmatter(readFileSync(join(root, path), 'utf8'));
        const tree = sourceParser.parse(body);
        visit(tree, 'text', n => {
          if (/\\(?:frac|dfrac|times|cdot|text|sqrt|lfloor|rfloor|lceil|rceil|bmod|sum|lvert|rvert|leq|geq|rightarrow|operatorname|Delta)\b/u.test(n.value)) {
            issues.push(`${folder}/${path}:${n.position?.start.line} raw LaTeX`);
          }
        });
        visit(tree, 'code', n => {
          if (n.lang === 'mermaid' && /^\s*stateDiagram(?:-v2)?\b/mu.test(n.value)) {
            const image = /^android-image="(\/images\/408-analysis\/[a-z0-9-]+\.png)"$/u.exec(n.meta ?? '');
            if (!image || !existsSync(join(process.cwd(), 'public', image[1]))) {
              issues.push(`${folder}/${path}:${n.position?.start.line} missing Android state diagram fallback`);
            }
          }
        });
      }
    }
    expect(issues).toEqual([]);
  }, 30_000);

  it('keeps the screenshot examples as math and a compatible Mermaid chart in both exports', async () => {
    const source = readFileSync(join(process.cwd(), 'content/docs', io + '.mdx'), 'utf8');
    const title = '第5章：输入输出管理';
    const options = { title, url: '/docs/' + io, sourcePath: io + '.mdx' };
    const android = renderAndroidMarkdown(source, options);
    const standard = await renderStaticMarkdown(source, options);
    for (const md of [android, standard]) {
      const tree = parser.parse(md);
      const formulas: string[] = [];
      visit(tree, 'inlineMath', n => { formulas.push(n.value); });
      expect(formulas).toContain(String.raw`K\times B`);
      expect(formulas).toContain(String.raw`Q=L\times K`);
      expect(formulas).toContain(String.raw`\lceil n/8\rceil\text{ B}`);
      expect(md).toContain('length = strlen(ptr);');
      expect(md).not.toContain('strlen$ptr$');
    }
    expect(android).toMatch(/!\[状态转换图\]\(<https:\/\/[^>]+\/images\/408-analysis\/[a-z0-9-]+\.png>\)/u);
    expect(android).not.toContain('stateDiagram-v2');
    expect(standard).toContain('stateDiagram-v2');
    expect(standard).not.toContain('android-image=');
    expect(standard).toContain('Blocked --> Ready: I/O完成并被唤醒');
  });
});
