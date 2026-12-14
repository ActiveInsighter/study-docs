/** Export authored question props without evaluating MDX/JavaScript. */
import { blankAnswerMathParts } from './blank-answer-display.mjs';
const QUESTION_TYPES = {
  single: '单选题', multiple: '多选题', boolean: '判断题', blank: '填空题', essay: '解答题',
};

// Locate a tag's closing >, respecting strings and nested prop expressions.
function readTag(source, start) {
  const match = /^<(\/)?([A-Za-z][\w.:-]*)(?=[\s>]|\/>)/u.exec(source.slice(start));
  if (!match) return null;
  let quote = null;
  let depth = 0;
  for (let end = start + match[0].length; end < source.length; end += 1) {
    const character = source[end];
    if (quote) {
      if (character === '\\') end += 1;
      else if (character === quote) quote = null;
    } else if ('"\'`'.includes(character)) quote = character;
    else if (character === '{') depth += 1;
    else if (character === '}') {
      if (depth === 0) return null;
      depth -= 1;
    } else if (depth === 0 && (character === '<' || character === '$')) {
      // A comparison such as $a<b$ is Markdown, not the start of a tag.
      return null;
    } else if (character === '>' && depth === 0) {
      return {
        name: match[2], close: Boolean(match[1]), end: end + 1,
        attributes: source.slice(start + match[0].length, end).replace(/\/\s*$/u, ''),
      };
    }
  }
  return null;
}

function decodeEntities(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/giu, (entity, key) => {
    if (key.startsWith('#')) {
      const point = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    }
    return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }[key.toLowerCase()] ?? entity;
  });
}

function literal(expression) {
  try { return JSON.parse(expression); } catch { /* Only literal strings below are also accepted. */ }
  // Read only quoted literal arrays, including MDX's single-quoted aliases.
  const quotedStrings = /^\[\s*((?:(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,?\s*)*)\]$/su.exec(expression);
  if (quotedStrings) return [...quotedStrings[1].matchAll(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/gu)].map((item) => literal(item[0]));
  // Single-quoted JS strings are common in authored MDX; never run expressions.
  if (/^'(?:[^'\\]|\\.)*'$/su.test(expression)) {
    return expression.slice(1, -1).replace(/\\(u[\da-f]{4}|x[\da-f]{2}|[\\'"nrtbfv])/giu, (_, escape) => {
      if (/^[ux]/iu.test(escape)) return String.fromCharCode(parseInt(escape.slice(1), 16));
      return { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v' }[escape] ?? escape;
    });
  }
  return undefined;
}

function readAttributes(source) {
  const attributes = {};
  let offset = 0;
  while (offset < source.length) {
    const match = /^\s*([\w:-]+)(?:\s*=\s*)?/u.exec(source.slice(offset));
    if (!match) { offset += 1; continue; }
    offset += match[0].length;
    const name = match[1];
    if (!match[0].includes('=')) { attributes[name] = true; continue; }
    const first = source[offset];
    if (first === '"' || first === "'") {
      const end = source.indexOf(first, offset + 1);
      if (end === -1) break;
      attributes[name] = decodeEntities(source.slice(offset + 1, end));
      offset = end + 1;
    } else if (first === '{') {
      let depth = 1;
      let quote = null;
      let end = offset + 1;
      for (; end < source.length && depth; end += 1) {
        const character = source[end];
        if (quote) {
          if (character === '\\') end += 1;
          else if (character === quote) quote = null;
        } else if ('"\'`'.includes(character)) quote = character;
        else if (character === '{') depth += 1;
        else if (character === '}') depth -= 1;
      }
      attributes[name] = literal(source.slice(offset + 1, end - 1).trim());
      offset = end;
    } else {
      // Invalid/unquoted values must not be mistaken for later attributes.
      const value = /^\S*/u.exec(source.slice(offset))[0];
      offset += value.length;
    }
  }
  return attributes;
}

function text(value) {
  return String(value).replace(/\s+/gu, ' ').trim().replace(/[\\`*_[\]<>]/gu, '\\$&');
}

function blankAnswerPreview(value, props) {
  const parts = blankAnswerMathParts(String(value), props.kind, props.answerFormat);
  // Preserve the math source verbatim. Escaping its backslashes or braces as
  // Markdown prose prevents both KaTeX and the Android answer sheet parsing it.
  return parts?.map((part) => part.math ? '$' + part.value + '$' : part.value).join('') ?? text(value);
}

function tagsOf(value) {
  const tags = typeof value === 'string' ? value.split(/[,，、]/u) : value;
  return Array.isArray(tags) ? [...new Set(tags.filter((tag) => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean))] : [];
}

function answerOf(question) {
  if (question.correct.length) return question.correct.join('');
  if (typeof question.answer === 'boolean') return question.answer ? '正确' : '错误';
  return question.blanks.join('；');
}

function formatAttrs(entries) {
  const parts = [];
  for (const [key, value] of entries) {
    if (value === undefined || value === null || value === '') continue;
    const safe = String(value).replace(/\s+/gu, ' ').trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    parts.push(`${key}="${safe}"`);
  }
  return parts.length ? `{${parts.join(' ')}}` : '';
}

const IMAGE_TAGS = new Set(['img', 'Image']);

export function imageMarkdown(props, resolveLink) {
  if (typeof props.src !== 'string') return null;
  const src = (resolveLink?.(props.src) ?? props.src).replace(/[<>\r\n]/gu, (character) => encodeURIComponent(character));
  const title = typeof props.title === 'string' ? ' "' + props.title.replace(/["\\]/gu, '\\$&') + '"' : '';
  return '![' + text(props.alt ?? '') + '](<' + src + '>' + title + ')';
}

const SUPPORTED_TAGS = new Set([
  'Question', 'Option', 'Solution', 'Blank', 'ExamArticle', 'Evidence',
  'Callout', 'Card', 'Cards', 'CardStep', 'CardSteps', 'Step', 'Steps',
  'Tab', 'Tabs', 'CodeBlockTab', 'CodeBlockTabs', 'CodeBlockTabsList', 'CodeBlockTabsTrigger',
  'Accordion', 'Accordions', ...IMAGE_TAGS, 'a', 'InlineSvg', 'WordCards', 'WordCardModeToggle', 'MindMap', 'MathPlot2D', 'MathPlot3D',
]);

/**
 * Convert question markers before the general MDX wrapper cleanup. A small
 * quote/brace-aware scanner handles multiline props and inline markers while
 * leaving fenced/inline code and unrelated components untouched.
 */
export function exportQuestionMarkdown(source, { android = false, resolveLink, resolveImage, renderWordCards } = {}) {
  const output = [];
  let counter = 0;
  let question = null;
  let fence = null;
  const tabsStack = [];
  for (let offset = 0; offset < source.length;) {
    if (offset === 0 || source[offset - 1] === '\n') {
      const end = source.indexOf('\n', offset);
      const lineEnd = end < 0 ? source.length : end + 1;
      const line = source.slice(offset, lineEnd);
      const marker = /^ {0,3}(`{3,}|~{3,})(.*)/u.exec(line);
      if (fence) {
        if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = null;
        output.push(line); offset = lineEnd; continue;
      }
      if (marker) { fence = marker[1]; output.push(line); offset = lineEnd; continue; }
    }
    if (source[offset] === '\n') {
      output.push('\n');
      offset += 1;
      continue;
    }
    if (source.startsWith('{/*', offset)) {
      const end = source.indexOf('*/}', offset + 3);
      if (end >= 0) { output.push(source.slice(offset, end + 3)); offset = end + 3; continue; }
    }
    if (source[offset] === '`') {
      const marker = /^`+/u.exec(source.slice(offset))[0];
      // Code spans require a run of exactly the same length, and cannot
      // cross a blank paragraph. An unmatched backtick in prose must not hide
      // later questions or consume part of a fenced code block.
      const paragraphBreak = source.slice(offset).search(/\r?\n[ \t]*\r?\n/u);
      const limit = paragraphBreak < 0 ? source.length : offset + paragraphBreak;
      const runs = /`+/gu;
      runs.lastIndex = offset + marker.length;
      let end = -1;
      for (let run; (run = runs.exec(source)) && run.index < limit;) {
        if (run[0].length === marker.length) { end = run.index; break; }
      }
      if (end >= 0) {
        output.push(source.slice(offset, end + marker.length)); offset = end + marker.length;
      } else {
        output.push(marker); offset += marker.length;
      }
      continue;
    }
    if (android && source[offset] === '$' && source[offset - 1] !== '\\' && source[offset - 1] !== '$') {
      const math = /^\$(?!\$)((?:\\[^\r\n]|[^\\$\r\n])+)\$(?![$\d])/u.exec(source.slice(offset));
      const formula = math?.[1].trim();
      if (formula) {
        output.push('$' + formula + '$');
        offset += math[0].length;
        continue;
      }
    }
    if (resolveLink && source.startsWith('](', offset)) {
      const link = /^\]\((\.{1,2}\/[^\s()]+)(?=[\s)])/u.exec(source.slice(offset));
      if (link) {
        output.push('](' + resolveLink(link[1]));
        offset += link[0].length;
        continue;
      }
    }
    const tag = source[offset] === '<' && source[offset - 1] !== '\\' ? readTag(source, offset) : null;
    if (!tag) {
      let end = offset + 1;
      while (end < source.length && !'<`{]$\n'.includes(source[end])) end += 1;
      output.push(source.slice(offset, end)); offset = end; continue;
    }
    // Skip entire unrelated tags, including their prop strings/expressions.
    // Otherwise JSX examples inside a chart's props could become real questions.
    if (!SUPPORTED_TAGS.has(tag.name)) {
      output.push(source.slice(offset, tag.end)); offset = tag.end; continue;
    }
    const selfClosing = /\/\s*>$/u.test(source.slice(offset, tag.end));
    const props = readAttributes(tag.attributes);
    let replacement;
    if ((android || resolveImage) && IMAGE_TAGS.has(tag.name) && !tag.close) {
      replacement = imageMarkdown(props, resolveImage ?? resolveLink);
    } else if ((android || resolveImage) && tag.name === 'a' && !tag.close && typeof props.href === 'string') {
      const whitespace = /^\s*/u.exec(source.slice(tag.end))[0];
      const imageTag = readTag(source, tag.end + whitespace.length);
      if (imageTag && IMAGE_TAGS.has(imageTag.name) && !imageTag.close) {
        const close = /^\s*<\/a\s*>/u.exec(source.slice(imageTag.end));
        const image = imageMarkdown(readAttributes(imageTag.attributes), resolveImage ?? resolveLink);
        if (close && image) {
          const target = (resolveLink?.(props.href) ?? props.href)
            .replace(/[<>\r\n]/gu, (character) => encodeURIComponent(character));
          replacement = '[' + image + '](<' + target + '>)';
          tag.end = imageTag.end + close[0].length;
        }
      }
    } else if (tag.name === 'Question') {
      if (tag.close) {
        const answer = question && !question.printed ? answerOf(question) : '';
        if (android && question?.blankKeys.length) {
          const attrs = formatAttrs([...question.attrs, ['blanks', JSON.stringify(question.blankKeys)]]);
          output[question.header] = '\n\n:::question ' + attrs + '\n\n';
        }
        if (android) {
          // Match authored solution previews so Android can typeset checked
          // fill-in answers even when the source has no explanatory Solution.
          const preview = question?.blankKeys.length ? '**答案：** ' + answer : answer;
          const sol = answer ? '\n\n:::solution 参考答案\n\n' + preview + '\n\n:::\n\n' : '\n\n';
          replacement = `${sol}:::\n\n`;
        } else {
          replacement = `${answer ? `\n\n**答案：** ${answer}` : ''}\n\n`;
        }
        question = null;
      } else {
        let number = null;
        if (props.number !== false) {
          if (props.number !== undefined) {
            number = props.number;
            if (String(number).trim() && Number.isInteger(Number(number))) counter = Number(number);
          } else number = ++counter;
        }
        question = { correct: [], blanks: [], optionCount: 0, answer: props.answer, printed: false, blankKeys: [] };
        const tags = tagsOf(props.tags);
        if (android) {
          question.header = output.length;
          question.attrs = [
            ['id', props.id],
            ['type', props.type ?? 'essay'],
            ['number', number === null ? undefined : String(number)],
            ['tags', tags.length ? tags.join('；') : undefined],
            ['points', props.points],
            ['answer', typeof props.answer === 'boolean' ? String(props.answer) : props.answer],
          ];
          const attrs = formatAttrs(question.attrs);
          replacement = `\n\n:::question${attrs ? ` ${attrs}` : ''}\n\n`;
        } else {
          const metadata = [`**题目${number === null ? '' : ` ${text(number)}`}**`];
          if (props.id !== undefined) metadata.push(`**题目 ID：** ${text(props.id)}`);
          if (props.type !== undefined) metadata.push(`**题型：** ${text(QUESTION_TYPES[props.type] ?? props.type)} (${text(props.type)})`);
          if (tags.length) metadata.push(`**标签：** ${tags.map(text).join('；')}`);
          if (props.points !== undefined) metadata.push(`**分值：** ${text(props.points)}`);
          replacement = `\n\n${metadata.join('\n\n')}\n\n`;
        }
      }
    } else if (tag.name === 'Option' && question) {
      if (tag.close) {
        replacement = android ? '\n\n:::\n\n' : '\n';
      } else {
        const letter = String.fromCharCode(65 + question.optionCount++);
        if (props.correct === true) question.correct.push(letter);
        if (android) {
          const attrs = formatAttrs([
            ['label', letter],
            ['correct', props.correct === true ? 'true' : undefined],
          ]);
          replacement = `\n\n:::option ${attrs}\n\n`;
        } else {
          const optionBody = source.slice(tag.end).trimStart();
          // A display formula must keep its opening fence on its own line.
          replacement = /^\$\$[ \t]*\r?\n/u.test(optionBody)
            ? `\n\n**${letter}.**\n\n`
            : `\n\n${letter}. `;
        }
        const whitespace = /^\s*/u.exec(source.slice(tag.end))[0];
        tag.end += whitespace.length;
      }
    } else if (tag.name === 'Solution' && question) {
      const answer = answerOf(question);
      if (android) {
        replacement = tag.close
          ? '\n\n:::\n\n'
          : `\n\n:::solution 参考答案与解析\n\n${answer ? `**答案：** ${answer}\n\n` : ''}`;
      } else {
        replacement = tag.close ? '\n\n' : `\n\n${answer ? `**答案：** ${answer}\n\n` : ''}**解析：**\n\n`;
      }
      if (!tag.close) question.printed = true;
    } else if (tag.name === 'Blank' && question) {
      const aliases = Array.isArray(props.aliases) ? props.aliases.filter((alias) => typeof alias === 'string') : [];
      if (props.answer !== undefined) {
        const override = typeof props.answerDisplay === 'string' && props.answerDisplay.trim();
        const answer = override
          ? blankAnswerPreview(override, { answerFormat: 'math' })
          : blankAnswerPreview(props.answer, props);
        const alternatives = override ? [] : aliases.map((alias) => blankAnswerPreview(alias, props));
        question.blanks.push(answer + (alternatives.length ? '（亦可：' + alternatives.join('、') + '）' : ''));
      }
      if (android) {
        question.blankKeys.push({
          answer: props.answer === undefined ? null : String(props.answer),
          aliases,
          kind: typeof props.kind === 'string' ? props.kind : undefined,
        });
      }
      replacement = android ? '`____`' : '____';
    } else if (tag.name === 'Evidence') {
      replacement = '';
    } else if (tag.name === 'ExamArticle') {
      const metadata = [];
      if (!tag.close) {
        if (props.title !== undefined) metadata.push(`**${text(props.title)}**`);
        if (props.titleTranslation !== undefined) metadata.push(`**译题：** ${text(props.titleTranslation)}`);
        if (props.source !== undefined) metadata.push(`**来源：** ${text(props.source)}`);
      }
      replacement = `\n\n${metadata.join('\n\n')}\n\n`;
    } else if ((android || resolveImage) && tag.name === 'InlineSvg' && selfClosing && typeof props.src === 'string') {
      const image = imageMarkdown(props, resolveImage ?? resolveLink);
      const caption = props.caption ? `\n\n${text(props.caption)}` : '';
      replacement = `\n\n${image}${caption}\n\n`;
    } else if (tag.name === 'WordCards' && selfClosing && renderWordCards) {
      replacement = renderWordCards(source.slice(offset, tag.end), android);
    } else if (tag.name === 'WordCardModeToggle' && selfClosing) {
      replacement = '';
    } else if (android && tag.name === 'MindMap' && selfClosing) {
      const outline = /\bmarkdown\s*=\s*\{\s*String\.raw`((?:\\.|[^`])*)`\s*\}/su.exec(tag.attributes)?.[1];
      if (outline) {
        const quoted = outline.trim().split(/\r?\n/u).map((line) => `> ${line}`).join('\n');
        replacement = `\n\n${quoted}\n\n`;
      }
    } else if (android && ['MathPlot2D', 'MathPlot3D'].includes(tag.name) && selfClosing) {
      const title = props.title ? `**${text(props.title)}**` : '';
      replacement = `\n\n${[title, props.description].filter(Boolean).join('\n\n')}\n\n`;
    } else if (android) {
      if (tag.name === 'Callout' && !selfClosing) {
        const types = { warn: 'warning', warning: 'warning', error: 'danger', danger: 'danger',
          idea: 'idea', tip: 'info', success: 'success', info: 'info', note: 'note' };
        const type = Object.hasOwn(types, props.type) ? types[props.type] : 'info';
        const title = typeof props.title === 'string' ? props.title.replace(/\s+/gu, ' ').trim() : '';
        replacement = tag.close ? '\n\n:::\n\n' : `\n\n:::${type}${title ? ` ${title}` : ''}\n\n`;
      } else if (tag.name === 'Steps') {
        replacement = tag.close ? '\n\n:::\n\n' : '\n\n:::steps\n\n';
      } else if (tag.name === 'Step') {
        const title = typeof props.title === 'string' ? props.title.replace(/\s+/gu, ' ').trim() : '';
        replacement = tag.close ? '\n\n:::\n\n' : `\n\n:::step${title ? ` ${title}` : ''}\n\n`;
      } else if (tag.name === 'CardSteps') {
        replacement = tag.close ? '\n\n:::\n\n' : '\n\n:::cardsteps\n\n';
      } else if (tag.name === 'CardStep') {
        if (tag.close) {
          replacement = '\n\n:::\n\n';
        } else {
          const attrs = formatAttrs([['icon', props.icon], ['tone', props.tone]]);
          const title = typeof props.title === 'string' ? props.title.replace(/\s+/gu, ' ').trim() : '';
          const desc = typeof props.description === 'string' ? props.description.trim() : '';
          const header = `:::cardstep${attrs ? ` ${attrs}` : ''}${title ? ` ${title}` : ''}`;
          replacement = selfClosing
            ? `\n\n${header}\n\n${desc ? `${desc}\n\n` : ''}:::\n\n`
            : `\n\n${header}\n\n${desc ? `${desc}\n\n` : ''}`;
        }
      } else if (tag.name === 'Cards') {
        replacement = tag.close ? '\n\n:::\n\n' : '\n\n:::cards\n\n';
      } else if (tag.name === 'Card') {
        if (tag.close) {
          replacement = '\n\n:::\n\n';
        } else {
          const attrs = formatAttrs([['icon', props.icon], ['tone', props.tone], ['href', resolveLink && typeof props.href === 'string' ? resolveLink(props.href) : props.href]]);
          const title = typeof props.title === 'string' ? props.title.replace(/\s+/gu, ' ').trim() : '';
          const desc = typeof props.description === 'string' ? props.description.trim() : '';
          const header = `:::card${attrs ? ` ${attrs}` : ''}${title ? ` ${title}` : ''}`;
          replacement = selfClosing
            ? `\n\n${header}\n\n${desc ? `${desc}\n\n` : ''}:::\n\n`
            : `\n\n${header}\n\n${desc ? `${desc}\n\n` : ''}`;
        }
      } else if (tag.name === 'Tabs' || tag.name === 'CodeBlockTabs') {
        const isCodeTabs = tag.name === 'CodeBlockTabs';
        if (tag.close) {
          tabsStack.pop();
          replacement = '\n\n:::\n\n';
        } else {
          const items = Array.isArray(props.items) ? props.items.map(String) : [];
          tabsStack.push({ items, index: 0 });
          replacement = isCodeTabs ? '\n\n:::codetabs\n\n' : '\n\n:::tabs\n\n';
        }
      } else if (tag.name === 'Tab' || tag.name === 'CodeBlockTab') {
        if (tag.close) {
          replacement = '\n\n:::\n\n';
        } else {
          const group = tabsStack.at(-1);
          const fallback = group?.items[group.index++];
          const label = props.value ?? props.title ?? props.name ?? fallback ?? 'Tab';
          replacement = `\n\n:::tab ${String(label).replace(/\s+/gu, ' ').trim()}\n\n`;
        }
      } else if (tag.name === 'CodeBlockTabsList' || tag.name === 'CodeBlockTabsTrigger') {
        replacement = '';
      } else if (tag.name === 'Accordions') {
        replacement = '';
      } else if (tag.name === 'Accordion') {
        const title = typeof props.title === 'string' ? props.title.replace(/\s+/gu, ' ').trim() : '';
        replacement = tag.close ? '\n\n:::\n\n' : `\n\n:::accordion${title ? ` ${title}` : ''}\n\n`;
      }
    } else if (['Callout', 'Card', 'CardStep', 'Tab', 'Accordion'].includes(tag.name) && !tag.close && !selfClosing) {
      const label = props.title ?? (tag.name === 'Tab' ? props.value : undefined);
      if (label !== undefined) {
        replacement = `**${text(label)}** `;
        if (props.description !== undefined) replacement += `\n\n${text(props.description)}\n\n`;
      }
    }
    output.push(replacement ?? source.slice(offset, tag.end));
    offset = tag.end;
  }
  return output.join('');
}
