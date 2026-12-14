import { Children, isValidElement, type ReactNode } from 'react';
import katex from 'katex';
import { blankAnswerMathParts } from '../../lib/blank-answer-display.mjs';

type Content = { children?: ReactNode };
type ReviewOption = Content & { correct?: boolean };
type ReviewBlank = { answer?: string; aliases?: string[]; kind?: string; answerFormat?: string; answerDisplay?: string };

export function Option({ children }: ReviewOption) { return <>{children}</>; }
export function Solution({ children }: Content) { return <>{children}</>; }

export function Blank(_props: ReviewBlank) {
  return <span aria-label="填空" className="inline-block min-w-14 border-b border-current align-baseline">&nbsp;</span>;
}

function mathAnswer(value: string, blank: ReviewBlank) {
  const parts = blankAnswerMathParts(blank.answerDisplay ?? value, blank.kind, blank.answerDisplay ? 'math' : blank.answerFormat);
  if (!parts) return value;
  return parts.map((part, i) => {
    if (!part.math) return part.value;
    try {
      return <span key={i} dangerouslySetInnerHTML={{ __html: katex.renderToString(part.value, {
        output: 'htmlAndMathml',
        strict: 'ignore',
        trust: false,
      }) }} />;
    } catch {
      return part.value;
    }
  });
}

const labels = { single: '单选题', multiple: '多选题', blank: '填空题', boolean: '判断题', essay: '解答题' };

export function Question({ children, id, type = 'essay', tags, points, number, answer }: Content & {
  id?: string;
  type?: keyof typeof labels;
  tags?: string;
  points?: number;
  number?: string | number | false;
  answer?: boolean | string;
}) {
  const stem: ReactNode[] = [];
  const options: ReviewOption[] = [];
  const blanks: ReviewBlank[] = [];
  const solutions: ReactNode[] = [];

  function collectBlanks(node: ReactNode) {
    if (!isValidElement<Content | ReviewBlank>(node)) return;
    if (node.type === Blank) blanks.push(node.props as ReviewBlank);
    else if ('children' in node.props) Children.forEach(node.props.children, collectBlanks);
  }

  function collect(node: ReactNode) {
    if (isValidElement<Content>(node)) {
      if (node.type === Option) { options.push(node.props as ReviewOption); return; }
      if (node.type === Solution) { solutions.push(node.props.children); return; }
      if (node.type === 'p') {
        const parts = Children.toArray(node.props.children).filter((p) => typeof p !== 'string' || p.trim());
        if (parts.length && parts.every((p) => isValidElement(p) && (p.type === Option || p.type === Solution))) {
          parts.forEach(collect);
          return;
        }
      }
    }
    collectBlanks(node);
    stem.push(node);
  }
  Children.forEach(children, collect);

  const correct = options.flatMap((option, i) => option.correct ? [String.fromCharCode(65 + i)] : []);
  const key = correct.length ? correct.join('、') : typeof answer === 'boolean' ? (answer ? '正确' : '错误') : answer;
  const label = labels[type];
  return (
    <section id={id} aria-label={label} data-math-review-question={type} className="my-5 min-w-0 scroll-mt-24 rounded-lg border border-fd-border px-4 py-3">
      <div className="text-sm text-fd-muted-foreground">{[typeof number === 'number' ? `第 ${number} 题` : number, label, points !== undefined ? `${points} 分` : null].filter(Boolean).join(' · ')}</div>
      {tags ? <div className="mt-1 text-xs text-fd-muted-foreground">{tags}</div> : null}
      <div className="min-w-0">{Children.toArray(stem)}</div>
      {options.length ? <ol type="A" className="my-2 pl-6">{options.map((option, i) => <li key={i} className="my-2 [&>p]:my-0">{option.children}</li>)}</ol> : null}
      {solutions.length || key !== undefined || blanks.some((blank) => blank.answer !== undefined) ? (
        <details className="mt-3 border-t border-fd-border pt-3">
          <summary className="cursor-pointer text-sm font-medium">{solutions.length ? '查看参考答案与解析' : '查看参考答案'}</summary>
          {key !== undefined ? <p><strong>答案：</strong>{key}</p> : null}
          {blanks.some((blank) => blank.answer !== undefined) ? (
            <p><strong>填空答案：</strong>{blanks.map((blank, i) => <span key={i}>{i ? '；' : ''}{blank.answer === undefined ? '—' : mathAnswer(blank.answer, blank)}{!blank.answerDisplay && blank.aliases?.length ? <>（亦可：{blank.aliases.map((alias, j) => <span key={j}>{j ? '、' : ''}{mathAnswer(alias, blank)}</span>)}）</> : null}</span>)}</p>
          ) : null}
          {Children.toArray(solutions)}
        </details>
      ) : null}
    </section>
  );
}
