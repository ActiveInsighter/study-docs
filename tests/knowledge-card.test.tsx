import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  KnowledgeBlock,
  KnowledgeCard,
  KnowledgeCards,
  KnowledgeDetail,
  KnowledgeFormula,
  KnowledgeMenu,
  KnowledgeQuestion,
  KnowledgeSection,
  KnowledgeSubpage,
} from '../components/knowledge-card';
import { resolveLucideIcon } from '../components/mdx/icon';

describe('KnowledgeCard component family', () => {
  it('renders header, tags, body, and omits expand button when no detail is provided', () => {
    const html = renderToStaticMarkup(
      <KnowledgeCards columns={2}>
        <KnowledgeCard
          title="贝叶斯公式"
          subtitle="由果溯因"
          badge="概率论"
          icon="sigma"
          tags={['条件概率', '高频']}
          tone="sage"
        >
          <p>核心概括内容</p>
        </KnowledgeCard>
      </KnowledgeCards>,
    );

    expect(html).toContain('kc-grid');
    expect(html).toContain('--kc-columns:2');
    expect(html).toContain('data-tone="sage"');
    expect(html).toContain('贝叶斯公式');
    expect(html).toContain('由果溯因');
    expect(html).toContain('概率论');
    expect(html).toContain('条件概率');
    expect(html).toContain('核心概括内容');
    expect(html).not.toContain('kc-expand-button');
  });

  it('renders expand button when KnowledgeDetail is present', () => {
    const html = renderToStaticMarkup(
      <KnowledgeCard title="页面置换算法" badge="408" tone="sky">
        <p>概括要点</p>
        <KnowledgeDetail subtitle="详细讲解">
          <KnowledgeSection title="对比" icon="layers">
            <KnowledgeBlock title="Clock" tone="success" icon="cpu">
              近似 LRU
            </KnowledgeBlock>
          </KnowledgeSection>
          <KnowledgeMenu label="二级专题">
            <KnowledgeSubpage title="例题 1" description="手算缺页次数" badge="例题" icon="pencil-line" hint="作答">
              <KnowledgeQuestion
                label="单选"
                stem={<p>题干</p>}
                options={[
                  { content: '选项 A', correct: true },
                  { content: '选项 B', correct: false },
                ]}
                solution={<p>解析</p>}
              />
            </KnowledgeSubpage>
          </KnowledgeMenu>
        </KnowledgeDetail>
      </KnowledgeCard>,
    );

    expect(html).toContain('kc-expand-button');
    expect(html).toContain('展开详解：页面置换算法');
    expect(html).toContain('概括要点');
  });

  it('renders KnowledgeFormula with label and note', () => {
    const html = renderToStaticMarkup(
      <KnowledgeFormula label="核心公式" note="完备事件组">
        <code>P(A|B)</code>
      </KnowledgeFormula>,
    );

    expect(html).toContain('kc-formula-label');
    expect(html).toContain('核心公式');
    expect(html).toContain('完备事件组');
  });

  it('resolves all Lucide icon names used in the blog showcase', () => {
    const icons = [
      'sigma',
      'lightbulb',
      'check-circle-2',
      'triangle-alert',
      'git-branch',
      'pencil-line',
      'sparkles',
      'repeat',
      'alert-circle',
      'layers',
      'zap',
      'bookmark',
      'table-2',
      'cpu',
      'help-circle',
      'workflow',
      'compass',
      'arrow-left-right',
      'code-2',
    ];
    for (const name of icons) {
      expect(resolveLucideIcon(name), name).toBeDefined();
    }
  });
});
