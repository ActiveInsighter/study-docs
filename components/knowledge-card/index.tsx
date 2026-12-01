import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { renderIcon } from '@/components/mdx/icon';
import {
  KnowledgeBlockClient,
  KnowledgeCardClient,
  KnowledgeCardsClient,
  KnowledgeDetailClient,
  KnowledgeFormulaClient,
  KnowledgeMenuClient,
  KnowledgeQuestionClient,
  KnowledgeSectionClient,
  KnowledgeSubpageClient,
  type KnowledgeBlockClientProps,
  type KnowledgeCardClientProps,
  type KnowledgeCardsProps,
  type KnowledgeDetailProps,
  type KnowledgeFormulaProps,
  type KnowledgeMenuProps,
  type KnowledgeQuestionOption,
  type KnowledgeQuestionProps,
  type KnowledgeSectionClientProps,
  type KnowledgeSubpageClientProps,
  type KnowledgeTone,
} from './knowledge-card-client';

export type {
  KnowledgeBlockTone,
  KnowledgeCardsProps,
  KnowledgeDetailProps,
  KnowledgeFormulaProps,
  KnowledgeMenuProps,
  KnowledgeQuestionOption,
  KnowledgeQuestionProps,
  KnowledgeTone,
} from './knowledge-card-client';

export type KnowledgeCardProps = Omit<KnowledgeCardClientProps, 'iconNode' | 'initialHasDetail'> & {
  /** Lucide icon name, emoji, or React node shown in the card header. */
  icon?: ReactNode;
};

export type KnowledgeSubpageProps = Omit<KnowledgeSubpageClientProps, 'iconNode'> & {
  /** Lucide icon name, emoji, or React node shown on the secondary menu item. */
  icon?: ReactNode;
};

export type KnowledgeSectionProps = Omit<KnowledgeSectionClientProps, 'iconNode'> & {
  icon?: ReactNode;
};

export type KnowledgeBlockProps = Omit<KnowledgeBlockClientProps, 'iconNode'> & {
  icon?: ReactNode;
};

function hasDetailElement(children: ReactNode): boolean {
  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) continue;
    if (child.type === KnowledgeDetail || child.type === KnowledgeDetailClient) return true;
    if (child.type === Fragment && hasDetailElement((child.props as { children?: ReactNode }).children)) {
      return true;
    }
  }
  return false;
}

export function KnowledgeCards(props: KnowledgeCardsProps) {
  return <KnowledgeCardsClient {...props} />;
}

export function KnowledgeCard({ icon, children, ...props }: KnowledgeCardProps) {
  return (
    <KnowledgeCardClient
      iconNode={renderIcon(icon)}
      initialHasDetail={hasDetailElement(children)}
      {...props}
    >
      {children}
    </KnowledgeCardClient>
  );
}

export function KnowledgeDetail(props: KnowledgeDetailProps) {
  return <KnowledgeDetailClient {...props} />;
}

export function KnowledgeMenu(props: KnowledgeMenuProps) {
  return <KnowledgeMenuClient {...props} />;
}

export function KnowledgeSubpage({ icon, ...props }: KnowledgeSubpageProps) {
  return <KnowledgeSubpageClient iconNode={renderIcon(icon)} {...props} />;
}

export function KnowledgeSection({ icon, ...props }: KnowledgeSectionProps) {
  return <KnowledgeSectionClient iconNode={renderIcon(icon)} {...props} />;
}

export function KnowledgeBlock({ icon, ...props }: KnowledgeBlockProps) {
  return <KnowledgeBlockClient iconNode={renderIcon(icon)} {...props} />;
}

export function KnowledgeFormula(props: KnowledgeFormulaProps) {
  return <KnowledgeFormulaClient {...props} />;
}

export function KnowledgeQuestion(props: KnowledgeQuestionProps) {
  return <KnowledgeQuestionClient {...props} />;
}
