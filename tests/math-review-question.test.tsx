import { evaluate } from '@mdx-js/mdx';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as runtime from 'react/jsx-runtime';
import { describe, expect, it } from 'vitest';
import { getPageMDXComponents } from '../components/mdx/page-components';

describe('考前知识点总结题卡', () => {
  it('keeps Markdown choices and fill-ins visible and the answers folded', async () => {
    const body = [
      '<Question id="test-multiple" type="multiple" points={5}>',
      '', '题干', '',
      '<Option correct>甲</Option>',
      '<Option>乙</Option>',
      '<Option correct>丙</Option>',
      '', '<Solution>', '', '解析正文', '', '</Solution>', '',
      '</Question>', '',
      '<Question id="test-blank" type="blank">',
      '', '结果 <Blank answer="3/2" kind="math" />。', '',
      '</Question>', '',
      '<Question id="test-boolean" type="boolean" answer={false}>',
      '', '判断命题。', '', '</Question>',
    ].join('\n');
    const { default: Content } = await evaluate(body, runtime);
    const components = getPageMDXComponents('math/pre-exam-summary/advanced-math/01/example.mdx');
    const html = renderToStaticMarkup(createElement(Content, { components }));
    expect(html).toContain('<ol type="A"');
    expect(html).toContain('5 分');
    expect(html).toContain('<strong>答案：</strong>A、C');
    expect(html.indexOf('<details')).toBeLessThan(html.indexOf('解析正文'));
    expect(html).not.toContain('<details open');
    expect(html).toContain('aria-label="填空"');
    expect(html).toContain('3/2');
    expect(html).toContain('<strong>答案：</strong>错误');
    expect(getPageMDXComponents('math/解题方法/example.mdx')).toBeUndefined();
  });
  it('typesets a text-graded piecewise answer on the website', async () => {
    const body = [
      '<Question id="piecewise" type="blank">',
      '',
      '结果 <Blank kind="text" answerFormat="math" answer="\\begin{cases} x, &amp; x&lt;0,\\\\ 1-x, &amp; x\\ge0 \\end{cases}" />。',
      '',
      '</Question>',
    ].join('\n');
    const { default: Content } = await evaluate(body, runtime);
    const components = getPageMDXComponents('math/pre-exam-summary/probability/example.mdx');
    const html = renderToStaticMarkup(createElement(Content, { components }));
    expect(html).toContain('<strong>填空答案：</strong>');
    expect(html).toContain('<math');
    expect(html).toContain('application/x-tex');
    expect(html).not.toContain('katex-error');
  });

});
