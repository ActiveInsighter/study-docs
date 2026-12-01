'use client';

import * as React from 'react';
import { ChevronRightIcon } from 'lucide-react';
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  ModalPane,
  ModalSplit,
  ModalTag,
  ModalTags,
  ModalTitle,
  ModalTrigger,
} from '@/components/ui/modal';
import {
  StudyCard,
  StudyCardAside,
  StudyCardHeader,
  StudyCardHero,
  StudyCardMain,
  StudyCardSection,
  StudyCardStage,
} from '@/components/ui/study-card';
import { cn } from '@/lib/utils';

export type KnowledgeTone = 'sage' | 'sand' | 'rose' | 'sky' | 'violet' | 'amber' | 'olive' | 'neutral';
export type KnowledgeBlockTone = 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'idea';

type KnowledgeCardContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  tags?: readonly string[];
  tone: KnowledgeTone;
  iconNode?: React.ReactNode;
  hasDetail: boolean;
  registerDetail: () => () => void;
};

const KnowledgeCardContext = React.createContext<KnowledgeCardContextValue | null>(null);

function useKnowledgeCard() {
  return React.useContext(KnowledgeCardContext);
}

/* -------------------------------------------------------------------------- */
/* Grid container                                                             */
/* -------------------------------------------------------------------------- */

export type KnowledgeCardsProps = React.ComponentProps<'div'> & {
  /** Maximum columns on wide screens (1-3). Defaults to 2. */
  columns?: 1 | 2 | 3;
};

export function KnowledgeCardsClient({ columns = 2, className, style, children, ...props }: KnowledgeCardsProps) {
  const clamped = Math.min(Math.max(Math.round(columns), 1), 3);
  const gridStyle = { '--kc-columns': clamped, ...style } as React.CSSProperties;

  return (
    <div data-slot="kc-grid" className={cn('kc-grid', className)} style={gridStyle} {...props}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main card                                                                  */
/* -------------------------------------------------------------------------- */

export type KnowledgeCardClientProps = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  tags?: readonly string[];
  iconNode?: React.ReactNode;
  tone?: KnowledgeTone;
  expandLabel?: string;
  initialHasDetail?: boolean;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeCardClient({
  title,
  subtitle,
  badge,
  tags,
  iconNode,
  tone = 'sage',
  expandLabel = '展开详解',
  initialHasDetail = false,
  className,
  children,
}: KnowledgeCardClientProps) {
  const [open, setOpen] = React.useState(false);
  const [detailCount, setDetailCount] = React.useState(0);
  const hasDetail = initialHasDetail || detailCount > 0;

  const registerDetail = React.useCallback(() => {
    setDetailCount((count) => count + 1);
    return () => setDetailCount((count) => Math.max(0, count - 1));
  }, []);

  const contextValue = React.useMemo<KnowledgeCardContextValue>(
    () => ({
      open,
      setOpen,
      title,
      subtitle,
      badge,
      tags,
      tone,
      iconNode,
      hasDetail,
      registerDetail,
    }),
    [open, title, subtitle, badge, tags, tone, iconNode, hasDetail, registerDetail],
  );

  const ariaLabel = typeof title === 'string' ? `${expandLabel}：${title}` : expandLabel;

  return (
    <KnowledgeCardContext.Provider value={contextValue}>
      <article className={cn('kc-card', className)} data-tone={tone}>
        <header className="kc-header">
          <div className="kc-header-row">
            <div className="kc-title-group">
              {iconNode ? (
                <span className="kc-icon" aria-hidden="true">
                  {iconNode}
                </span>
              ) : null}
              <div className="kc-title-text">
                <h3 className="kc-title">{title}</h3>
                {subtitle ? <p className="kc-subtitle">{subtitle}</p> : null}
              </div>
            </div>

            {badge || hasDetail ? (
              <div className="kc-header-actions">
                {badge ? <span className="kc-badge">{badge}</span> : null}
                {hasDetail ? (
                  <button
                    type="button"
                    className="kc-expand-button"
                    aria-label={ariaLabel}
                    title={expandLabel}
                    onClick={() => setOpen(true)}
                  >
                    <ExpandIcon />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {tags?.length ? (
            <ul className="kc-tags" aria-label="知识点标签">
              {tags.map((tag, index) => (
                <li key={`${tag}-${index}`} className="kc-tag">
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        <div className="kc-body">{children}</div>
      </article>
    </KnowledgeCardContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* Expanded detail modal                                                      */
/* -------------------------------------------------------------------------- */

export type KnowledgeDetailProps = {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  tags?: readonly string[];
  /** Optional left-hand summary pane. When omitted, the modal uses a single wide column. */
  aside?: React.ReactNode;
  asideRatio?: number;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  height?: string;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeDetailClient({
  title: titleProp,
  subtitle: subtitleProp,
  badge: badgeProp,
  tags: tagsProp,
  aside,
  asideRatio = 0.37,
  size = 'lg',
  height = '44rem',
  className,
  children,
}: KnowledgeDetailProps) {
  const card = useKnowledgeCard();
  if (!card) return null;

  const { open, setOpen, registerDetail } = card;

  React.useEffect(() => registerDetail(), [registerDetail]);

  const title = titleProp ?? card.title;
  const subtitle = subtitleProp ?? card.subtitle;
  const badge = badgeProp ?? card.badge;
  const tags = tagsProp ?? card.tags;
  const hasAside = aside !== undefined && aside !== null;

  return (
    <StudyCard
      open={open}
      onOpenChange={setOpen}
      count={1}
      size={size}
      height={height}
      tint={card.tone === 'neutral' ? undefined : 'var(--kc-accent)'}
      data-tone={card.tone}
      className={cn('kc-detail', className)}
    >
      <StudyCardHeader
        badge={badge}
        title={title}
        titleMode={hasAside ? 'scrolled' : 'always'}
        tags={
          tags?.length
            ? tags.map((tag, index) => (
                <ModalTag key={`${tag}-${index}`}>{tag}</ModalTag>
              ))
            : undefined
        }
      />

      <StudyCardStage ratio={hasAside ? asideRatio : undefined}>
        {hasAside ? (
          <StudyCardAside className="kc-detail-aside">
            <StudyCardHero
              className="kc-detail-hero"
              title={title}
              subtitle={subtitle}
              badge={card.iconNode}
            />
            <div className="kc-detail-aside-body">{aside}</div>
          </StudyCardAside>
        ) : null}

        <StudyCardMain className="kc-detail-main">
          {!hasAside && subtitle ? <p className="kc-detail-lead">{subtitle}</p> : null}
          <div className="kc-detail-flow">{children}</div>
        </StudyCardMain>
      </StudyCardStage>
    </StudyCard>
  );
}

/* -------------------------------------------------------------------------- */
/* Secondary menu & pushed sub-page                                           */
/* -------------------------------------------------------------------------- */

export type KnowledgeMenuProps = {
  label?: React.ReactNode;
  meta?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeMenuClient({ label, meta, description, className, children }: KnowledgeMenuProps) {
  return (
    <StudyCardSection label={label} meta={meta} className={cn('kc-menu-section', className)}>
      {description ? <p className="kc-menu-description">{description}</p> : null}
      <div className="kc-menu-list" role="list">
        {children}
      </div>
    </StudyCardSection>
  );
}

export type KnowledgeSubpageClientProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  iconNode?: React.ReactNode;
  tags?: readonly string[];
  hint?: React.ReactNode;
  aside?: React.ReactNode;
  asideRatio?: number;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeSubpageClient({
  title,
  description,
  badge,
  iconNode,
  tags,
  hint,
  aside,
  asideRatio = 0.36,
  className,
  children,
}: KnowledgeSubpageClientProps) {
  const card = useKnowledgeCard();
  const hasAside = aside !== undefined && aside !== null;
  const splitColumns = `${asideRatio}fr ${1 - asideRatio}fr`;

  return (
    <Modal>
      <ModalTrigger className={cn('kc-menu-item', className)} role="listitem">
        {iconNode ? (
          <span className="kc-menu-item-icon" aria-hidden="true">
            {iconNode}
          </span>
        ) : null}
        <span className="kc-menu-item-body">
          <span className="kc-menu-item-top">
            <span className="kc-menu-item-title">{title}</span>
            {badge ? <span className="kc-menu-item-badge">{badge}</span> : null}
          </span>
          {description ? <span className="kc-menu-item-desc">{description}</span> : null}
          {tags?.length ? (
            <span className="kc-menu-item-tags">
              {tags.map((tag, index) => (
                <span key={`${tag}-${index}`} className="kc-menu-item-tag">
                  {tag}
                </span>
              ))}
            </span>
          ) : null}
        </span>
        <span className="kc-menu-item-trail" aria-hidden="true">
          {hint ? <span className="kc-menu-item-hint">{hint}</span> : null}
          <ChevronRightIcon className="kc-menu-item-chevron" />
        </span>
      </ModalTrigger>

      <ModalContent
        size="lg"
        height="44rem"
        data-tone={card?.tone ?? 'sage'}
        className="kc-subpage"
      >
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>
          {tags?.length ? (
            <ModalTags>
              {tags.map((tag, index) => (
                <ModalTag key={`${tag}-${index}`}>{tag}</ModalTag>
              ))}
            </ModalTags>
          ) : null}
        </ModalHeader>

        {hasAside ? (
          <ModalSplit columns={splitColumns}>
            <ModalPane tone="muted" className="kc-subpage-aside">
              {badge ? <span className="kc-subpage-badge">{badge}</span> : null}
              {description ? <p className="kc-subpage-desc">{description}</p> : null}
              <div className="kc-detail-aside-body">{aside}</div>
            </ModalPane>
            <ModalPane className="kc-subpage-main">
              <div className="kc-detail-flow">{children}</div>
            </ModalPane>
          </ModalSplit>
        ) : (
          <ModalBody className="kc-subpage-body">
            {badge || description ? (
              <div className="kc-subpage-intro">
                {badge ? <span className="kc-subpage-badge">{badge}</span> : null}
                {description ? <p className="kc-subpage-desc">{description}</p> : null}
              </div>
            ) : null}
            <div className="kc-detail-flow">{children}</div>
          </ModalBody>
        )}
      </ModalContent>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Structured content helpers                                                 */
/* -------------------------------------------------------------------------- */

export type KnowledgeSectionClientProps = {
  title?: React.ReactNode;
  meta?: React.ReactNode;
  iconNode?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeSectionClient({ title, meta, iconNode, className, children }: KnowledgeSectionClientProps) {
  const label =
    title || iconNode ? (
      <span className="kc-section-label">
        {iconNode ? (
          <span className="kc-section-icon" aria-hidden="true">
            {iconNode}
          </span>
        ) : null}
        <span>{title}</span>
      </span>
    ) : undefined;

  return (
    <StudyCardSection label={label} meta={meta} className={cn('kc-section', className)}>
      <div className="kc-section-body">{children}</div>
    </StudyCardSection>
  );
}

export type KnowledgeBlockClientProps = {
  title?: React.ReactNode;
  iconNode?: React.ReactNode;
  tone?: KnowledgeBlockTone;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeBlockClient({
  title,
  iconNode,
  tone = 'neutral',
  className,
  children,
}: KnowledgeBlockClientProps) {
  return (
    <div className={cn('kc-block', className)} data-block-tone={tone}>
      {title || iconNode ? (
        <div className="kc-block-head">
          {iconNode ? (
            <span className="kc-block-icon" aria-hidden="true">
              {iconNode}
            </span>
          ) : null}
          {title ? <div className="kc-block-title">{title}</div> : null}
        </div>
      ) : null}
      <div className="kc-block-body">{children}</div>
    </div>
  );
}

export type KnowledgeFormulaProps = {
  label?: React.ReactNode;
  note?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeFormulaClient({ label, note, className, children }: KnowledgeFormulaProps) {
  return (
    <div className={cn('kc-formula', className)}>
      {label ? <div className="kc-formula-label">{label}</div> : null}
      <div className="kc-formula-math">{children}</div>
      {note ? <div className="kc-formula-note">{note}</div> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Interactive practice question                                              */
/* -------------------------------------------------------------------------- */

export type KnowledgeQuestionOption = {
  label?: string;
  content: React.ReactNode;
  correct?: boolean;
};

export type KnowledgeQuestionProps = {
  type?: 'single' | 'essay';
  label?: React.ReactNode;
  stem: React.ReactNode;
  options?: readonly KnowledgeQuestionOption[];
  solution?: React.ReactNode;
  placeholder?: string;
  className?: string;
};

export function KnowledgeQuestionClient({
  type = 'single',
  label,
  stem,
  options = [],
  solution,
  placeholder = '先独立思考或写出关键步骤，再对照参考解析。',
  className,
}: KnowledgeQuestionProps) {
  const inputName = React.useId();
  const [selected, setSelected] = React.useState<number | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [draft, setDraft] = React.useState('');

  const answerIndex = options.findIndex((option) => option.correct);
  const isSingle = type === 'single' && options.length > 0;
  const isCorrect = isSingle && selected !== null && selected === answerIndex;

  const reset = () => {
    setSubmitted(false);
    setSelected(null);
    setDraft('');
  };

  return (
    <section className={cn('kc-question', className)} aria-label={typeof label === 'string' ? label : '练习题'}>
      {label ? <div className="kc-question-label">{label}</div> : null}
      <div className="kc-question-stem">{stem}</div>

      {isSingle ? (
        <fieldset className="kc-question-options" disabled={submitted}>
          {options.map((option, index) => {
            const optionLetter = option.label ?? String.fromCharCode(65 + index);
            const checked = selected === index;
            const state = submitted
              ? option.correct
                ? 'correct'
                : checked
                  ? 'wrong'
                  : 'idle'
              : checked
                ? 'selected'
                : 'idle';

            return (
              <label key={index} className="kc-question-option" data-state={state}>
                <input
                  type="radio"
                  name={inputName}
                  value={index}
                  checked={checked}
                  onChange={() => setSelected(index)}
                  className="kc-question-radio"
                />
                <span className="kc-question-key">{optionLetter}</span>
                <span className="kc-question-content">{option.content}</span>
              </label>
            );
          })}
        </fieldset>
      ) : (
        <label className="kc-question-draft">
          <span className="kc-question-draft-label">我的作答</span>
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={3}
            placeholder={placeholder}
            className="kc-question-textarea"
          />
        </label>
      )}

      <div className="kc-question-actions">
        <button
          type="button"
          className="kc-question-btn kc-question-btn-primary"
          disabled={submitted || (isSingle && selected === null)}
          onClick={() => setSubmitted(true)}
        >
          {isSingle ? '提交答案' : '查看参考解析'}
        </button>
        {submitted ? (
          <button type="button" className="kc-question-btn" onClick={reset}>
            重新作答
          </button>
        ) : null}
      </div>

      {submitted ? (
        <div className="kc-question-result" aria-live="polite">
          <div className="kc-question-verdict" data-correct={isSingle ? String(isCorrect) : undefined}>
            {isSingle
              ? answerIndex >= 0
                ? `${isCorrect ? '回答正确' : '回答有误'} · 参考答案：${options[answerIndex]?.label ?? String.fromCharCode(65 + answerIndex)}`
                : '已提交作答'
              : '参考解析'}
          </div>
          {solution ? <div className="kc-question-solution">{solution}</div> : null}
        </div>
      ) : null}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

function ExpandIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
    </svg>
  );
}
