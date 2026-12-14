import type { MDXComponents } from 'mdx/types';
import { Blank, Option, Question, Solution } from './math-review-question';

/** Components registered only for specific documentation pages. */
const pageComponentRegistry: Record<string, MDXComponents> = {};

export function getPageMDXComponents(path: string): MDXComponents | undefined {
  const normalized = path.replaceAll('\\', '/');
  if (normalized.startsWith('math/pre-exam-summary/') || normalized.startsWith('math/past-exam-analysis/')) return { Blank, Option, Question, Solution };
  return pageComponentRegistry[normalized];
}
