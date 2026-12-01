'use client';

import { ChevronRight, Maximize2 } from 'lucide-react';
import { createContext, useContext, useId, useRef, type ReactNode } from 'react';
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
import styles from './knowledge-card.module.css';

const KnowledgeCardContext = createContext<{ title: string; tags?: readonly string[] } | null>(null);

export function KnowledgeCard({
  title,
  tags,
  children,
}: {
  title: string;
  tags?: readonly string[];
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <KnowledgeCardContext.Provider value={{ title, tags }}>
      <Modal>
        <article aria-labelledby={titleId} className={styles.card}>
          <header className={styles.cardHeader}>
            <div className={styles.cardHeading}>
              <div id={titleId} className={styles.cardTitle}>{title}</div>
              {tags?.length ? (
                <ul className={styles.tags} aria-label="标签">
                  {tags.map((tag) => <li key={tag}>{tag}</li>)}
                </ul>
              ) : null}
            </div>
            <ModalTrigger
              aria-label={`展开${title}`}
              title="展开详解"
              className={styles.expand}
            >
              <Maximize2 aria-hidden="true" size={16} />
            </ModalTrigger>
          </header>
          <div className={styles.summary}>{children}</div>
        </article>
      </Modal>
    </KnowledgeCardContext.Provider>
  );
}

/** The card's main sheet. Include this once, after the card's summary. */
export function KnowledgeCardDetails({ children }: { children: ReactNode }) {
  const card = useContext(KnowledgeCardContext);
  if (!card) throw new Error('KnowledgeCardDetails must be inside KnowledgeCard.');

  return (
    <ModalContent size="lg">
      <ModalHeader>
        <ModalTitle>{card.title}</ModalTitle>
        {card.tags?.[0] ? (
          <ModalTags aria-hidden="true"><ModalTag>{card.tags[0]}</ModalTag></ModalTags>
        ) : null}
      </ModalHeader>
      <KnowledgeReading>{children}</KnowledgeReading>
    </ModalContent>
  );
}

/** An entry that opens a second page in the same sheet. */
export function KnowledgeCardPage({
  title,
  label,
  description,
  children,
}: {
  title: string;
  label?: string;
  description?: string;
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);

  return (
    <Modal>
      <ModalTrigger
        className={styles.pageLink}
        onClick={(event) => { trigger.current = event.currentTarget; }}
      >
        <span className={styles.pageLinkCopy}>
          <span className={styles.pageLinkHeading}>
            {label ? <span className={styles.pageLabel}>{label}</span> : null}
            <strong>{title}</strong>
          </span>
          {description ? <span className={styles.pageLinkDescription}>{description}</span> : null}
        </span>
        <ChevronRight aria-hidden="true" size={17} />
      </ModalTrigger>
      <ModalContent finalFocus={trigger}>
        <ModalHeader>
          <ModalTitle>{title}</ModalTitle>
          {label ? <ModalTags aria-hidden="true"><ModalTag>{label}</ModalTag></ModalTags> : null}
        </ModalHeader>
        <KnowledgeReading>{children}</KnowledgeReading>
      </ModalContent>
    </Modal>
  );
}

function KnowledgeReading({ children }: { children: ReactNode }) {
  return (
    <ModalBody>
      <div className={`prose ${styles.reading}`}>{children}</div>
    </ModalBody>
  );
}
