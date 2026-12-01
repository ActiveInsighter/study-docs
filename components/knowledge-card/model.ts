export type KnowledgeToneName =
  | 'sage'
  | 'terracotta'
  | 'rose'
  | 'sky'
  | 'plum'
  | 'amber'
  | 'olive'
  | 'neutral';

export type KnowledgeTone = KnowledgeToneName | 1 | 2 | 3 | 4 | 5 | 6 | 7;

const TONE_ORDER: readonly KnowledgeToneName[] = [
  'sage',
  'sky',
  'terracotta',
  'plum',
  'amber',
  'olive',
  'rose',
];

const NUMBER_TO_TONE: Record<number, KnowledgeToneName> = {
  1: 'sage',
  2: 'terracotta',
  3: 'rose',
  4: 'sky',
  5: 'plum',
  6: 'amber',
  7: 'olive',
};

/** CSS tint colour passed to StudyCard so the modal aside gets a matching soft wash. */
const TONE_TINT: Record<KnowledgeToneName, string | undefined> = {
  sage: 'var(--word-card-sage-accent)',
  terracotta: 'var(--word-card-tone-2-accent)',
  rose: 'var(--word-card-tone-3-accent)',
  sky: 'var(--word-card-tone-4-accent)',
  plum: 'var(--word-card-tone-5-accent)',
  amber: 'var(--word-card-tone-6-accent)',
  olive: 'var(--word-card-tone-7-accent)',
  neutral: undefined,
};

export function resolveKnowledgeTone(tone: KnowledgeTone | undefined, index = 0): KnowledgeToneName {
  if (typeof tone === 'number') {
    return NUMBER_TO_TONE[tone] ?? TONE_ORDER[((tone - 1) % TONE_ORDER.length + TONE_ORDER.length) % TONE_ORDER.length];
  }
  if (tone) return tone;
  return TONE_ORDER[index % TONE_ORDER.length];
}

export function getKnowledgeToneTint(tone: KnowledgeToneName): string | undefined {
  return TONE_TINT[tone];
}
