'use client';

import { useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Eye, Maximize2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import styles from './knowledge-cards.module.css';

type KnowledgeCard = {
  id: string;
  title: string;
  kind: '概念' | '公式' | '辨析';
  summary: string;
  notation?: readonly string[];
  application: ReactNode;
  example: ReactNode;
  pitfall?: ReactNode;
  quiz: { prompt: string; answer: string };
};

export function KnowledgeCards({ cards }: { cards: readonly KnowledgeCard[] }) {
  const [mode, setMode] = useState<'read' | 'quiz'>('read');
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(() => new Set());
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const activeCard = activeIndex === null ? undefined : cards[activeIndex];
  const quiz = mode === 'quiz';

  function changeMode(nextMode: typeof mode) {
    if (nextMode === mode) return;
    setMode(nextMode);
    setRevealed(new Set());
  }

  function toggleAnswer(id: string) {
    setRevealed((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className={styles.deck} aria-label="概率论知识点卡">
      <div className={styles.toolbar}>
        <span>{cards.length} 张知识点卡</span>
        <div className={styles.mode} role="group" aria-label="学习模式">
          <button type="button" aria-pressed={!quiz} onClick={() => changeMode('read')}>浏览</button>
          <button type="button" aria-pressed={quiz} onClick={() => changeMode('quiz')}>自测</button>
        </div>
      </div>

      <div className={styles.grid}>
        {cards.map((card, index) => (
          <article key={card.id} className={styles.card} data-kind={card.kind}>
            <div className={styles.cardTop}>
              <span className={styles.kind}>{card.kind}</span>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`查看${card.title}详情`}
                onClick={(event) => {
                  opener.current = event.currentTarget;
                  setActiveIndex(index);
                }}
              >
                <Maximize2 aria-hidden size={17} />
              </button>
            </div>
            <div className={styles.title}>{card.title}</div>
            {quiz ? (
              <>
                <div className={styles.summary}>{card.quiz.prompt}</div>
                <QuizAnswer card={card} revealed={revealed.has(card.id)} onToggle={toggleAnswer} />
              </>
            ) : (
              <>
                <div className={styles.summary}>{card.summary}</div>
                {card.notation && (
                  <div className={styles.notation}>
                    {card.notation.map((line) => <div key={line}>{line}</div>)}
                  </div>
                )}
              </>
            )}
          </article>
        ))}
      </div>

      <Dialog open={Boolean(activeCard)} onOpenChange={(open) => { if (!open) setActiveIndex(null); }}>
        <DialogContent
          className={styles.dialog}
          finalFocus={() => opener.current}
          showCloseButton
        >
          {activeCard && activeIndex !== null && (
            <>
              <div className={styles.dialogHeader} data-kind={activeCard.kind}>
                <span className={styles.kind}>{activeCard.kind}</span>
                <DialogTitle className={styles.dialogTitle}>{activeCard.title}</DialogTitle>
                <div className={styles.summary}>{quiz ? activeCard.quiz.prompt : activeCard.summary}</div>
                {quiz && (
                  <QuizAnswer card={activeCard} revealed={revealed.has(activeCard.id)} onToggle={toggleAnswer} />
                )}
              </div>
              {(!quiz || revealed.has(activeCard.id)) && (
                <dl className={styles.details}>
                  <div><dt>什么时候用</dt><dd>{activeCard.application}</dd></div>
                  <div><dt>例子</dt><dd>{activeCard.example}</dd></div>
                  {activeCard.pitfall && <div><dt>容易弄错</dt><dd>{activeCard.pitfall}</dd></div>}
                </dl>
              )}
              <nav className={styles.navigation} aria-label="卡片切换">
                <button type="button" disabled={activeIndex === 0} onClick={() => setActiveIndex(activeIndex - 1)}>
                  <ChevronLeft aria-hidden size={16} /> 上一张
                </button>
                <span aria-live="polite">{activeIndex + 1} / {cards.length}</span>
                <button type="button" disabled={activeIndex === cards.length - 1} onClick={() => setActiveIndex(activeIndex + 1)}>
                  下一张 <ChevronRight aria-hidden size={16} />
                </button>
              </nav>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function QuizAnswer({
  card,
  revealed,
  onToggle,
}: {
  card: KnowledgeCard;
  revealed: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className={styles.reveal}>
      <button type="button" aria-expanded={revealed} onClick={() => onToggle(card.id)}>
        <Eye aria-hidden size={16} /> {revealed ? '收起答案' : '显示答案'}
      </button>
      <div aria-live="polite">
        {revealed && <div className={styles.answer}>{card.quiz.answer}</div>}
      </div>
    </div>
  );
}
