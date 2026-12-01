'use client';

import * as React from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Cpu,
  FileText,
  GitBranch,
  HelpCircle,
  Layers,
  Lightbulb,
  ListChecks,
  PenLine,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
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
  studyCardReveal,
} from '@/components/ui/study-card';
import { cn } from '@/lib/utils';
import { getKnowledgeToneTint, resolveKnowledgeTone, type KnowledgeTone, type KnowledgeToneName } from './model';

/* ------------------------------------------------------------------------ */
/* Icon helper (curated client icons + emoji/ReactNode passthrough)           */
/* ------------------------------------------------------------------------ */

const CLIENT_ICONS: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  'book-open': BookOpen,
  calculator: Calculator,
  'check-circle': CheckCircle2,
  code: Code2,
  cpu: Cpu,
  'file-text': FileText,
  'git-branch': GitBranch,
  'help-circle': HelpCircle,
  layers: Layers,
  lightbulb: Lightbulb,
  'list-checks': ListChecks,
  'pen-line': PenLine,
  sparkles: Sparkles,
  'triangle-alert': TriangleAlert,
};

function renderMenuIcon(icon: React.ReactNode) {
  if (!icon) return null;
  if (typeof icon === 'string') {
    const key = icon.trim().toLowerCase();
    const IconComp = CLIENT_ICONS[key];
    if (IconComp) return <IconComp aria-hidden />;
    return <span aria-hidden="true">{icon}</span>;
  }
  return icon;
}

/* ------------------------------------------------------------------------ */
/* Deck context (links cards inside <KnowledgeCards> into one StudyCard)      */
/* ------------------------------------------------------------------------ */

type CardRegistration = {
  id: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  tags?: readonly string[];
  tone: KnowledgeToneName;
  modalSize: 'md' | 'lg' | 'xl' | 'full';
  modalHeight: 'auto' | 'fixed' | string;
  asideRatio: number;
  summary: React.ReactNode;
  detail: React.ReactNode;
  aside?: React.ReactNode;
  expandRef: React.RefObject<HTMLButtonElement | null>;
  cardRef: React.RefObject<HTMLElement | null>;
};

type KnowledgeDeckContextValue = {
  register: (entry: CardRegistration) => () => void;
  openCard: (id: string) => void;
  getIndex: (id: string) => number;
};

const KnowledgeDeckContext = React.createContext<KnowledgeDeckContextValue | null>(null);

const DECK_LABELS = { group: '切换知识点', prev: '上一个知识点', next: '下一个知识点' };

type KnowledgeCardsProps = {
  /** Number of columns on wide screens (1–3, default 2). */
  columns?: 1 | 2 | 3;
  className?: string;
  children: React.ReactNode;
};

/**
 * A responsive grid of KnowledgeCard items that share a single StudyCard
 * modal deck so readers can step between cards with ← / → or swipe.
 */
export function KnowledgeCards({ columns = 2, className, children }: KnowledgeCardsProps) {
  const [cards, setCards] = React.useState<CardRegistration[]>([]);
  const [open, setOpen] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string | null>(null);

  const register = React.useCallback((entry: CardRegistration) => {
    setCards((prev) => {
      const exists = prev.some((item) => item.id === entry.id);
      const next = exists
        ? prev.map((item) => (item.id === entry.id ? entry : item))
        : [...prev, entry];
      // Keep visual DOM order so 1 / N and ← / → match the grid.
      return [...next].sort((a, b) => {
        const nodeA = a.cardRef.current;
        const nodeB = b.cardRef.current;
        if (!nodeA || !nodeB || nodeA === nodeB) return 0;
        const pos = nodeA.compareDocumentPosition(nodeB);
        if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
        if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
        return 0;
      });
    });
    return () => {
      setCards((prev) => prev.filter((item) => item.id !== entry.id));
    };
  }, []);

  const openCard = React.useCallback((id: string) => {
    setActiveId(id);
    setOpen(true);
  }, []);

  const getIndex = React.useCallback(
    (id: string) => cards.findIndex((item) => item.id === id),
    [cards],
  );

  const deckValue = React.useMemo<KnowledgeDeckContextValue>(
    () => ({ register, openCard, getIndex }),
    [register, openCard, getIndex],
  );

  const activeIndex = Math.max(
    0,
    activeId ? cards.findIndex((item) => item.id === activeId) : 0,
  );
  const activeCard = cards[activeIndex];

  const handleIndexChange = React.useCallback(
    (nextIndex: number) => {
      const target = cards[nextIndex];
      if (target) setActiveId(target.id);
    },
    [cards],
  );

  const finalFocus = React.useCallback(
    () => activeCard?.expandRef.current ?? true,
    [activeCard],
  );

  return (
    <KnowledgeDeckContext.Provider value={deckValue}>
      <div
        className={cn('kc-grid', className)}
        data-columns={columns}
        style={{ '--kc-cols': columns } as React.CSSProperties}
      >
        {children}
      </div>
      {activeCard ? (
        <KnowledgeDetailModal
          cards={cards}
          index={activeIndex}
          open={open}
          onOpenChange={setOpen}
          onIndexChange={handleIndexChange}
          finalFocus={finalFocus}
        />
      ) : null}
    </KnowledgeDeckContext.Provider>
  );
}

/* ------------------------------------------------------------------------ */
/* Slot components                                                           */
/* ------------------------------------------------------------------------ */

/** Summary / overview content displayed on the card face (and mirrored in the modal aside). */
export function KnowledgeSummary({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** Detailed explanation content displayed inside the expanded modal. */
export function KnowledgeDetail({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** Optional extra content placed in the modal's left aside below the summary. */
export function KnowledgeAside({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/* ------------------------------------------------------------------------ */
/* Child slot extraction                                                     */
/* ------------------------------------------------------------------------ */

function unwrapElements(node: React.ReactNode): React.ReactNode[] {
  const result: React.ReactNode[] = [];
  React.Children.forEach(node, (child) => {
    if (React.isValidElement(child) && child.type === React.Fragment) {
      result.push(...unwrapElements((child.props as { children?: React.ReactNode }).children));
    } else if (child !== null && child !== undefined && child !== false) {
      result.push(child);
    }
  });
  return result;
}

function splitCardSlots(children: React.ReactNode) {
  const nodes = unwrapElements(children);
  const summaryParts: React.ReactNode[] = [];
  const detailParts: React.ReactNode[] = [];
  const asideParts: React.ReactNode[] = [];

  for (const child of nodes) {
    if (React.isValidElement(child)) {
      if (child.type === KnowledgeDetail) {
        detailParts.push((child.props as { children?: React.ReactNode }).children);
        continue;
      }
      if (child.type === KnowledgeAside) {
        asideParts.push((child.props as { children?: React.ReactNode }).children);
        continue;
      }
      if (child.type === KnowledgeSummary) {
        summaryParts.push((child.props as { children?: React.ReactNode }).children);
        continue;
      }
    }
    summaryParts.push(child);
  }

  return {
    summary: summaryParts.length > 0 ? <>{summaryParts}</> : null,
    detail: detailParts.length > 0 ? <>{detailParts}</> : null,
    aside: asideParts.length > 0 ? <>{asideParts}</> : null,
  };
}

/* ------------------------------------------------------------------------ */
/* KnowledgeCard                                                             */
/* ------------------------------------------------------------------------ */

export type KnowledgeCardProps = {
  /** Card title in the top bar. */
  title: React.ReactNode;
  /** Optional secondary title, formula or English term. */
  subtitle?: React.ReactNode;
  /** Optional category / status capsule in the top bar. */
  badge?: React.ReactNode;
  /** Optional topic tags displayed in the top bar and modal header. */
  tags?: readonly string[];
  /** Visual palette: 'sage' | 'terracotta' | 'rose' | 'sky' | 'plum' | 'amber' | 'olive' | 'neutral' or 1..7. */
  tone?: KnowledgeTone;
  /** Accessible label / tooltip for the expand button. */
  expandLabel?: string;
  /** Modal width preset. */
  modalSize?: 'md' | 'lg' | 'xl' | 'full';
  /** Modal height ('auto', 'fixed', or CSS length like '44rem'). */
  modalHeight?: 'auto' | 'fixed' | string;
  /** Left aside ratio in wide-screen modal (0.2–0.8, default 0.38). */
  asideRatio?: number;
  defaultOpen?: boolean;
  className?: string;
  children?: React.ReactNode;
};

export function KnowledgeCard({
  title,
  subtitle,
  badge,
  tags,
  tone,
  expandLabel = '展开详解',
  modalSize = 'lg',
  modalHeight = '44rem',
  asideRatio = 0.38,
  defaultOpen = false,
  className,
  children,
}: KnowledgeCardProps) {
  const id = React.useId();
  const deck = React.useContext(KnowledgeDeckContext);
  const cardRef = React.useRef<HTMLElement>(null);
  const expandRef = React.useRef<HTMLButtonElement>(null);
  const [standaloneOpen, setStandaloneOpen] = React.useState(defaultOpen);

  const { summary, detail, aside } = React.useMemo(() => splitCardSlots(children), [children]);
  const hasModalContent = Boolean(detail || aside);
  const deckIndex = deck ? deck.getIndex(id) : 0;
  const resolvedTone = resolveKnowledgeTone(tone, deckIndex >= 0 ? deckIndex : 0);

  React.useLayoutEffect(() => {
    if (!deck) return;
    return deck.register({
      id,
      title,
      subtitle,
      badge,
      tags,
      tone: resolvedTone,
      modalSize,
      modalHeight,
      asideRatio,
      summary,
      detail,
      aside,
      expandRef,
      cardRef,
    });
  }, [
    deck,
    id,
    title,
    subtitle,
    badge,
    tags,
    resolvedTone,
    modalSize,
    modalHeight,
    asideRatio,
    summary,
    detail,
    aside,
  ]);

  const handleExpand = () => {
    if (deck) {
      deck.openCard(id);
    } else {
      setStandaloneOpen(true);
    }
  };

  const standaloneCard = React.useMemo<CardRegistration>(
    () => ({
      id,
      title,
      subtitle,
      badge,
      tags,
      tone: resolvedTone,
      modalSize,
      modalHeight,
      asideRatio,
      summary,
      detail,
      aside,
      expandRef,
      cardRef,
    }),
    [id, title, subtitle, badge, tags, resolvedTone, modalSize, modalHeight, asideRatio, summary, detail, aside],
  );

  return (
    <>
      <article
        ref={cardRef}
        className={cn('kc-card', className)}
        data-tone={resolvedTone}
      >
        <header className="kc-header">
          <div className="kc-header-main">
            {badge ? <span className="kc-badge">{badge}</span> : null}
            <div className="kc-title-group">
              <h3 className="kc-title">{title}</h3>
              {subtitle ? <span className="kc-subtitle">{subtitle}</span> : null}
            </div>
            {tags?.length ? (
              <div className="kc-tags" aria-label="标签">
                {tags.map((tag) => (
                  <span className="kc-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          {hasModalContent ? (
            <button
              ref={expandRef}
              type="button"
              className="kc-expand-button"
              aria-label={typeof title === 'string' ? `${expandLabel}：${title}` : expandLabel}
              title={expandLabel}
              onClick={handleExpand}
            >
              <ExpandIcon />
            </button>
          ) : null}
        </header>

        {summary ? <div className="kc-body">{summary}</div> : null}
      </article>

      {!deck && hasModalContent ? (
        <KnowledgeDetailModal
          cards={[standaloneCard]}
          index={0}
          open={standaloneOpen}
          onOpenChange={setStandaloneOpen}
          onIndexChange={() => {}}
          finalFocus={() => expandRef.current ?? true}
        />
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------------ */
/* Modal Detail View (StudyCard)                                             */
/* ------------------------------------------------------------------------ */

function KnowledgeDetailModal({
  cards,
  index,
  open,
  onOpenChange,
  onIndexChange,
  finalFocus,
}: {
  cards: readonly CardRegistration[];
  index: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onIndexChange: (index: number) => void;
  finalFocus: () => HTMLElement | boolean | null | undefined;
}) {
  const card = cards[index];
  if (!card) return null;

  const tint = getKnowledgeToneTint(card.tone);

  return (
    <StudyCard
      open={open}
      onOpenChange={onOpenChange}
      count={cards.length}
      index={index}
      onIndexChange={onIndexChange}
      itemKey={card.id}
      labels={DECK_LABELS}
      size={card.modalSize}
      height={card.modalHeight}
      tint={tint}
      className="kc-detail"
      data-tone={card.tone}
      finalFocus={finalFocus}
    >
      <StudyCardHeader
        title={card.title}
        titleMode="scrolled"
        badge={card.badge}
        tags={
          card.tags?.length
            ? card.tags.map((tag) => <ModalTag key={tag}>{tag}</ModalTag>)
            : undefined
        }
      />
      <StudyCardStage ratio={card.asideRatio}>
        <StudyCardAside className="kc-detail-side">
          <StudyCardHero
            className="kc-detail-hero"
            title={card.title}
            subtitle={card.subtitle}
          >
            {card.tags?.length ? (
              <div className="kc-detail-tags" aria-label="标签">
                {card.tags.map((tag) => (
                  <span className="kc-detail-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </StudyCardHero>

          {card.summary ? (
            <StudyCardSection label="核心概览" className="kc-detail-overview" {...studyCardReveal(1)}>
              <div className="kc-detail-summary-box">{card.summary}</div>
            </StudyCardSection>
          ) : null}

          {card.aside ? (
            <div className="kc-detail-aside-extra" {...studyCardReveal(2)}>
              {card.aside}
            </div>
          ) : null}
        </StudyCardAside>

        <StudyCardMain className="kc-detail-main">
          <div className="kc-detail-content" {...studyCardReveal(1)}>
            {card.detail}
          </div>
        </StudyCardMain>
      </StudyCardStage>
    </StudyCard>
  );
}

/* ------------------------------------------------------------------------ */
/* Structured Detail Building Blocks                                         */
/* ------------------------------------------------------------------------ */

export type KnowledgeSectionProps = {
  label: React.ReactNode;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** A structured section inside <KnowledgeDetail>. */
export function KnowledgeSection({
  label,
  meta,
  icon,
  className,
  children,
}: KnowledgeSectionProps) {
  return (
    <StudyCardSection
      label={
        <span className="kc-section-title">
          {icon ? <span className="kc-section-icon">{renderMenuIcon(icon)}</span> : null}
          <span>{label}</span>
        </span>
      }
      meta={meta}
      className={cn('kc-section', className)}
    >
      <div className="kc-section-body">{children}</div>
    </StudyCardSection>
  );
}

export type KnowledgeMenuProps = {
  label?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/**
 * A grouped list of secondary menu links inside <KnowledgeDetail>.
 * Each <KnowledgeMenuItem> opens a pushed sub-page in the modal stack.
 */
export function KnowledgeMenu({
  label = '深入与拓展',
  meta = '点击查看详情',
  className,
  children,
}: KnowledgeMenuProps) {
  return (
    <StudyCardSection label={label} meta={meta} className={cn('kc-menu-section', className)}>
      <div className="kc-menu-list" role="list">
        {children}
      </div>
    </StudyCardSection>
  );
}

export type KnowledgeMenuItemProps = {
  /** Link row title and sub-page header title. */
  title: React.ReactNode;
  /** Optional short 1-line description shown under the title in the menu row. */
  description?: React.ReactNode;
  /** Optional status/category pill on the right of the menu row and in the sub-page header. */
  badge?: React.ReactNode;
  /** Optional trailing hint text before the chevron. */
  meta?: React.ReactNode;
  /** Optional Lucide icon name (curated set), emoji, or ReactNode. */
  icon?: React.ReactNode;
  /** Sub-page modal size (defaults to inheriting or 'lg'). */
  size?: 'md' | 'lg' | 'xl' | 'full';
  className?: string;
  children: React.ReactNode;
};

/**
 * A clickable secondary menu item inside <KnowledgeMenu> that pushes
 * a nested <Modal> sub-page onto the StudyCard sheet.
 */
export function KnowledgeMenuItem({
  title,
  description,
  badge,
  meta,
  icon,
  size = 'lg',
  className,
  children,
}: KnowledgeMenuItemProps) {
  const iconNode = renderMenuIcon(icon);

  return (
    <Modal>
      <div role="listitem" className="kc-menu-row">
        <ModalTrigger
          render={
            <button type="button" className={cn('kc-menu-item', className)}>
              {iconNode ? <span className="kc-menu-icon">{iconNode}</span> : null}
              <span className="kc-menu-text">
                <span className="kc-menu-title">{title}</span>
                {description ? <span className="kc-menu-desc">{description}</span> : null}
              </span>
              <span className="kc-menu-trail">
                {badge ? <span className="kc-menu-badge">{badge}</span> : null}
                {meta ? <span className="kc-menu-meta">{meta}</span> : null}
                <ChevronRight className="kc-menu-chevron" aria-hidden="true" />
              </span>
            </button>
          }
        />
      </div>

      <ModalContent size={size} className="kc-subpage">
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>
          {badge ? (
            <ModalTags>
              <ModalTag>{badge}</ModalTag>
            </ModalTags>
          ) : null}
        </ModalHeader>
        <ModalBody className="kc-subpage-body">
          {description ? <p className="kc-subpage-lead">{description}</p> : null}
          <div className="kc-subpage-content">{children}</div>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

export type KnowledgeRevealProps = {
  /** Toggle button label (e.g. "查看参考答案与解析"). */
  label?: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: React.ReactNode;
};

/**
 * A clean collapsible reveal block for answers, hints, or proofs inside
 * a KnowledgeCard or its secondary menu sub-pages.
 */
export function KnowledgeReveal({
  label = '查看解析',
  defaultOpen = false,
  className,
  children,
}: KnowledgeRevealProps) {
  const [open, setOpen] = React.useState(defaultOpen);
  const contentId = React.useId();

  return (
    <div className={cn('kc-reveal', className)} data-open={open ? '' : undefined}>
      <button
        type="button"
        className="kc-reveal-trigger"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>{label}</span>
        <ChevronDown className="kc-reveal-chevron" aria-hidden="true" />
      </button>
      {open ? (
        <div id={contentId} className="kc-reveal-body">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
    </svg>
  );
}
