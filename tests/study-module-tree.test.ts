import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderAndroidMarkdown } from '../lib/markdown-export.mjs';

const docsRoot = join(process.cwd(), 'content', 'docs');

function readJson(path: string) {
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

describe('study module metadata structure', () => {
  const rootMeta = readJson(join(docsRoot, 'meta.json'));
  const mathMeta = readJson(join(docsRoot, 'math', 'meta.json'));
  const politicsMeta = readJson(join(docsRoot, 'politics', 'meta.json'));
  const englishMeta = readJson(join(docsRoot, 'english', 'meta.json'));
  const englishVocabularyMeta = readJson(
    join(docsRoot, 'english', 'vocabulary', 'meta.json'),
  );
  const englishSupplementMeta = readJson(
    join(docsRoot, 'english', 'supplement-vocabulary', 'meta.json'),
  );
  const englishPhraseMeta = readJson(join(docsRoot, 'english', 'phrases', 'meta.json'));
  const coursesMeta = readJson(join(docsRoot, '408', 'meta.json'));
  const coursesSummaryMeta = readJson(join(docsRoot, '408', 'knowledge2', 'meta.json'));
  const coursesComputerOrganizationMeta = readJson(
    join(docsRoot, '408', 'knowledge2', 'computer-organization', 'meta.json'),
  );
  const coursesDataStructureMeta = readJson(
    join(docsRoot, '408', 'knowledge2', 'data-structure', 'meta.json'),
  );
  const coursesOperatingSystemMeta = readJson(
    join(docsRoot, '408', 'knowledge2', 'operating_system', 'meta.json'),
  );
  const coursesComputerNetworkMeta = readJson(
    join(docsRoot, '408', 'knowledge2', 'computer_network', 'meta.json'),
  );
  const coursesExamMeta = readJson(join(docsRoot, '408', 'exam', 'meta.json'));

  it('exposes exactly five physical and sidebar root modules', () => {
    expect(rootMeta.pages).toEqual(['politics', 'english', 'math', '408', 'algorithm']);

    const rootDirectories = readdirSync(docsRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    expect(rootDirectories).toEqual(['408', 'algorithm', 'english', 'math', 'politics'].sort());
  });

  it('keeps the active math study collections in order', () => {
    expect(mathMeta.root).toBe(true);
    expect(mathMeta.pages).toEqual([
      'index',
      'formulas',
      'mind-maps',
      'visualizations',
      '题目分析',
      'past-exam-analysis',
      '解题方法',
      '考前21记',
      'pre-exam-summary',
    ]);
  });

  it('exposes the four complete 408 courses at the module root', () => {
    expect(coursesMeta.root).toBe(true);
    expect(coursesMeta.pages).toEqual([
      'index',
      'syllabus-frequency',
      'knowledge2',
      'mind-maps',
      'choice-analysis',
      'essay-analysis',
      'exam',
    ]);
    const essayRoot = join(docsRoot, '408', 'essay-analysis');
    expect(readJson(join(essayRoot, 'meta.json')).pages).toEqual([
      'index', 'data-structure', 'computer-organization', 'operating_system', 'computer_network',
    ]);
    const retired = readdirSync(join(docsRoot, '408'));
    expect(retired).not.toContain('选择题解题方法');
    expect(retired).not.toContain('大题解题方法');
    expect(coursesSummaryMeta.pages).toEqual([
      'index',
      'data-structure',
      'computer-organization',
      'operating_system',
      'computer_network',
    ]);
    expect(coursesComputerOrganizationMeta.pages).toEqual([
      'index',
      '01-computer-system-overview',
      '02-data-representation',
      '03-storage-system',
      '04-instruction-system',
      '05-cpu',
      '06-bus-io',
    ]);
    expect(coursesDataStructureMeta.pages).toEqual([
      'index',
      '01-introduction',
      '02-linear-list',
      '03-stack-queue-array',
      '04-string',
      '05-tree',
      '06-graph',
      '07-search',
      '08-sort',
    ]);
    expect(coursesOperatingSystemMeta.pages).toEqual([
      'index',
      '01-computer-system-overview',
      '02-process-management',
      '03-memory-management',
      '04-file-management',
      '05-io-management',
    ]);
    expect(coursesComputerNetworkMeta.pages).toEqual([
      'index',
      '01-network-architecture',
      '02-physical-layer',
      '03-data-link-layer',
      '04-network-layer',
      '05-transport-layer',
      '06-application-layer',
    ]);
    expect(coursesExamMeta.pages).toEqual(['index']);
  });

  it('keeps politics reviews, past-exam analysis and essay summaries in order', () => {
    expect(politicsMeta.pages).toEqual([
      'index',
      'special-review',
      'past-exam-analysis',
      'essay-summary',
      'xiao-1000-notes',
      'beisong-shouce',
      '27肖帽子题背诵版',
    ]);
    const analysis = join(docsRoot, 'politics', 'past-exam-analysis');
    const groups = [
      ['marxism-principles', 6], ['mao-zedong-thought', 4],
      ['xi-jinping-thought', 6], ['modern-chinese-history', 6],
      ['ideology-morality-law', 4],
    ] as const;
    expect(readJson(join(analysis, 'meta.json')).pages).toEqual(['index', ...groups.map(([slug]) => slug)]);
    const analysisLanding = readFileSync(join(analysis, 'index.mdx'), 'utf8');
    for (const [slug, count] of groups) {
      expect(analysisLanding).toContain(`/docs/politics/past-exam-analysis/${slug}/01/`);
      const chapters = Array.from({length: count}, (_, i) => String(i + 1).padStart(2, '0'));
      expect(readJson(join(analysis, slug, 'meta.json')).pages).toEqual(chapters);
      for (const chapter of chapters) {
        expect(readFileSync(join(analysis, slug, chapter + '.mdx'), 'utf8')).toMatch(/^---\ntitle: /u);
      }
    }
    const essays = ['34-mayuan', '35-maozhongte', '36-shigang', '37-sixiufazhi', '38-dangdai'];
    const essayRoot = join(docsRoot, 'politics', 'essay-summary');
    expect(readJson(join(essayRoot, 'meta.json')).pages).toEqual(['index', ...essays]);
    const landing = readFileSync(join(essayRoot, 'index.mdx'), 'utf8');
    for (const slug of essays) {
      expect(landing).toContain('/docs/politics/essay-summary/' + slug + '/');
      expect(readFileSync(join(essayRoot, slug + '.mdx'), 'utf8'))
        .toContain('title: "第' + slug.slice(0, 2) + '题');
    }
  });

  it('keeps the 408 outline and frequency as separate pages with their tables', () => {
    const directory = join(docsRoot, '408', 'syllabus-frequency');
    expect(readJson(join(directory, 'meta.json')).pages).toEqual(['index', 'frequency']);
    const outline = readFileSync(join(directory, 'index.mdx'), 'utf8');
    const frequency = readFileSync(join(directory, 'frequency.mdx'), 'utf8');
    expect(readFileSync(join(docsRoot, '408', 'index.md'), 'utf8')).toContain('./syllabus-frequency/');
    expect(outline.match(/^### /gmu)).toHaveLength(24);
    expect(frequency.match(/^\| 20\d{2} \|/gmu)).toHaveLength(432);
    expect(frequency).not.toMatch(/^\|.*笔记页数.*\|/mu);
  });

  it('organizes English vocabulary as a dedicated eight-part study path', () => {
    expect(englishMeta.pages).toEqual([
      'index',
      'vocabulary',
      'supplement-vocabulary',
      'basic-vocabulary',
      'junior-vocabulary',
      'phrases',
      'kaoyan-methods',
      'kaoyan-changnanju',
      'knowledge-points',
      'translation-summary-1210',
      'essay-vocabulary',
      'essay-topic-words',
    ]);
    expect(englishVocabularyMeta.pages).toEqual([
      'index',
      'module-01',
      'module-02',
      'module-03',
      'module-04',
      'module-05',
      'module-06',
      'module-07',
      'module-08',
    ]);
  });

  it('publishes the essay topic glossary as a single page without tables', () => {
    const englishRoot = join(docsRoot, 'english');
    const glossary = join(englishRoot, 'essay-topic-words');
    expect(readJson(join(glossary, 'meta.json')).pages).toEqual(['index']);
    expect(readFileSync(join(englishRoot, 'index.mdx'), 'utf8'))
      .toContain('href="/docs/english/essay-topic-words/"');
    const page = readFileSync(join(glossary, 'index.mdx'), 'utf8');
    expect(page).not.toMatch(/^\s*\|.*\|/mu);
    expect(page.match(/^\d+\. \*\*/gmu)).toHaveLength(30);
  });

  it('publishes the remaining junior vocabulary as compact, non-duplicated tables', () => {
    const vocabularyRoot = join(docsRoot, 'english', 'junior-vocabulary');
    const sections = { 'a-d': 277, 'e-l': 277, 'm-r': 215, 's-z': 254, appendix: 136 };
    expect(readJson(join(vocabularyRoot, 'meta.json')).pages).toEqual([
      'index',
      ...Object.keys(sections),
    ]);

    const cardWords = new Set<string>();
    const cardRoot = join(process.cwd(), 'data', 'vocabulary');
    for (const folder of ['basic-source', 'kaoyan-source', 'supplemental-source', 'phrase-source']) {
      const sourceDir = join(cardRoot, folder);
      for (const file of readdirSync(sourceDir).filter((name) => name.endsWith('.json'))) {
        const cards = JSON.parse(readFileSync(join(sourceDir, file), 'utf8')) as { word: string }[];
        for (const { word } of cards) {
          for (const form of word.split('/')) cardWords.add(form.trim());
        }
      }
    }

    const shortWords = new Set<string>();
    for (const [section, count] of Object.entries(sections)) {
      const body = readFileSync(join(vocabularyRoot, section + '.mdx'), 'utf8');
      const rows = body.split('\n').filter((line) =>
        line.startsWith('| ') && !line.startsWith('| 单词 |') && !line.startsWith('| --- |'),
      );
      expect(rows).toHaveLength(count);
      for (const row of rows) {
        const [, headword, phonetic, meaning, end, ...extra] = row.split('|');
        expect(end).toBe('');
        expect(extra).toHaveLength(0);
        expect(phonetic).toMatch(/\/[^/]+\//u);
        expect(meaning).toMatch(/\p{Script=Han}/u);
        for (const form of headword.split('/').map((word) => word.trim())) {
          expect(cardWords.has(form), form).toBe(false);
          expect(shortWords.has(form), form).toBe(false);
          shortWords.add(form);
        }
      }
    }
  });

  it('organizes additional English card sets into focused review paths', () => {
    expect(englishSupplementMeta.pages).toEqual([
      'index',
      'module-01',
      'module-02',
      'module-03',
    ]);
    expect(englishPhraseMeta.pages).toEqual([
      'index',
      'module-01',
      'module-02',
      'module-03',
      'module-04',
    ]);
  });

  it.each(['vocabulary', 'supplement-vocabulary', 'phrases'])(
    'renders every %s overview link in its own route and without raw JSX',
    (route) => {
      const dir = join(docsRoot, 'english', route);
      const source = readFileSync(join(dir, 'index.mdx'), 'utf8');
      const pages = readJson(join(dir, 'meta.json')).pages as string[];
      const expected = pages.filter((page) => page.startsWith('module-'))
        .map((page) => `/docs/english/${route}/${page}`);
      expect(expected.length).toBeGreaterThan(0);
      const links = (text: string) => [...text.matchAll(/\bhref="([^"]+)"/gu)].map((match) => match[1]);
      expect(links(source)).toEqual(expected);
      const android = renderAndroidMarkdown(source, { title: '目录' });
      expect(links(android)).toEqual(expected);
      expect(android).not.toMatch(/\{module\.|\.map\(\(module\)/u);
    },
  );
});
