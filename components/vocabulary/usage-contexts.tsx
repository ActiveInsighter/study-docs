import type { WordFrequency, WordUsage } from './model';
import { SenseExample } from './sense-example';

export function FrequencySummary({ frequency }: { frequency: WordFrequency }) {
  return (
    <p className="wc-frequency" aria-label="词条频次">
      {[
        `总频次 ${frequency.total}`, `考研真题 ${frequency.exam}`, `扇贝外刊 ${frequency.articles}`,
        `六级真题 ${frequency.cet6}`, `文档数 ${frequency.documents}`,
      ].map((item) => <span key={item}>{item}</span>)}
    </p>
  );
}

export function UsageContexts({ usages }: { usages: readonly WordUsage[] }) {
  return (
    <div className="wc-senses" aria-label="义项与例句">
      {usages.map(({ gloss, examples }) => (
        <div className="wc-sense" key={gloss}>
          <div className="wc-sense-row">
            <span className="wc-sense-dot" aria-hidden="true" />
            <span className="wc-sense-gloss">{gloss}</span>
          </div>
          <div className="wc-sense-examples">
            {examples.map((example) => <SenseExample key={example.text} example={example} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
