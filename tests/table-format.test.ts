import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { visit } from 'unist-util-visit';
import { renderAndroidMarkdown, renderStaticMarkdown } from '../lib/markdown-export.mjs';

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

const tables = [
  ['math/解题方法/01-calculus/09-多元函数积分学/46-第二类曲面积分', '题型', '空间闭曲线积分', 4, 7, '★★★★★'],
  ['math/解题方法/01-calculus/03-微分中值定理/18-罗尔中值定理', '缺失条件', '开区间可导', 3, 3, '唯一最低点不可导'],
  ['408/knowledge2/data-structure/05-tree/03-search-balanced-tree', '特性', '局部条件', 3, 7, '无连续红结点、各路径黑高一致等'],
  ['algorithm/11-dynamic-programming/15-01-背包阶段总结', '类型', '可达性', 3, 4, 'dp[j] || dp[j-w]'],
] as const;

describe('table formatting in Study Docs exports', () => {
  it.each(tables)('preserves the header, row widths and last cell in %s', async (page, header, rowLabel, columns, rows, lastCell) => {
    const source = readFileSync(`content/docs/${page}.mdx`, 'utf8');
    const title = 'Table regression';
    const exports = [
      renderAndroidMarkdown(source, { title, sourcePath: `${page}.mdx` }),
      await renderStaticMarkdown(source, { title, url: `/docs/${page}` }),
    ];

    for (const output of exports) {
      const candidates: Array<{ widths: number[]; lastCell: string }> = [];
      visit(parser.parse(output), 'table', (table) => {
        const text = (node: object) => {
          const values: string[] = [];
          visit(node as Parameters<typeof visit>[0], (child) => {
            if ('value' in child && typeof child.value === 'string') values.push(child.value);
          });
          return values.join('');
        };
        if (text(table.children[0]?.children[0]) !== header) return;
        const row = table.children.find((entry) => text(entry.children[0]) === rowLabel);
        if (row) candidates.push({
          widths: table.children.map((entry) => entry.children.length),
          lastCell: text(row.children.at(-1)!),
        });
      });

      expect(candidates).toEqual([{ widths: Array(rows + 1).fill(columns), lastCell }]);
    }
  });
});
