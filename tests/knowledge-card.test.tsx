import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
  KnowledgeCard,
  KnowledgeCards,
  KnowledgeDetail,
  KnowledgeMenu,
  KnowledgeMenuItem,
  KnowledgeReveal,
  KnowledgeSection,
  KnowledgeSummary,
  getKnowledgeToneTint,
  resolveKnowledgeTone,
} from '../components/knowledge-card';

describe('KnowledgeCard', () => {
  it('resolves named and numeric tones with matching StudyCard tints', () => {
    expect(resolveKnowledgeTone('sky', 0)).toBe('sky');
    expect(resolveKnowledgeTone(4, 0)).toBe('sky');
    expect(resolveKnowledgeTone(undefined, 1)).toBe('sky');
    expect(getKnowledgeToneTint('sky')).toBe('var(--word-card-tone-4-accent)');
    expect(getKnowledgeToneTint('neutral')).toBeUndefined();
  });

  it('renders top bar (badge, title, subtitle, tags, expand button) and summary body', () => {
    const html = renderToStaticMarkup(
      <KnowledgeCard
        title="贝叶斯定理"
        subtitle="Bayes' Theorem"
        badge="概率论"
        tags={['条件概率', '核心公式']}
        tone="sky"
      >
        <KnowledgeSummary>
          <p>用证据更新先验概率。</p>
        </KnowledgeSummary>
        <KnowledgeDetail>
          <KnowledgeSection label="公式拆解" meta="四个核心概率" icon="sparkles">
            <p>详细推导</p>
          </KnowledgeSection>
          <KnowledgeMenu label="例题与延伸">
            <KnowledgeMenuItem
              title="例题：医疗检测阳性率"
              description="求真实患病概率"
              badge="例题"
              icon="calculator"
            >
              <KnowledgeReveal label="查看解析">
                <p>答案内容</p>
              </KnowledgeReveal>
            </KnowledgeMenuItem>
          </KnowledgeMenu>
        </KnowledgeDetail>
      </KnowledgeCard>,
    );

    expect(html).toContain('data-tone="sky"');
    expect(html).toContain('kc-badge');
    expect(html).toContain('概率论');
    expect(html).toContain('贝叶斯定理');
    expect(html).toContain("Bayes&#x27; Theorem");
    expect(html).toContain('条件概率');
    expect(html).toContain('核心公式');
    expect(html).toContain('kc-expand-button');
    expect(html).toContain('用证据更新先验概率。');
  });

  it('omits the expand button when no detail or aside is provided', () => {
    const html = renderToStaticMarkup(
      <KnowledgeCard title="纯概括卡片">
        <p>只有主界面内容。</p>
      </KnowledgeCard>,
    );

    expect(html).toContain('纯概括卡片');
    expect(html).toContain('只有主界面内容。');
    expect(html).not.toContain('kc-expand-button');
  });

  it('renders KnowledgeCards grid with column configuration', () => {
    const html = renderToStaticMarkup(
      <KnowledgeCards columns={3}>
        <KnowledgeCard title="卡片一">内容一</KnowledgeCard>
        <KnowledgeCard title="卡片二">内容二</KnowledgeCard>
      </KnowledgeCards>,
    );

    expect(html).toContain('kc-grid');
    expect(html).toContain('data-columns="3"');
    expect(html).toContain('卡片一');
    expect(html).toContain('卡片二');
  });
});
