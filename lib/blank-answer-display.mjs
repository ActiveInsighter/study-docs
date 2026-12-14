// Only format a preview. The original answer, aliases and grading kind stay
// untouched, including when a formula is graded as text rather than a number.
export function blankAnswerMathParts(value, kind, answerFormat) {
  if (kind !== 'math' && answerFormat !== 'math') return null;
  const input = value.trim();
  const delimited = /^(\${1,2})([^$]+)\1$/su.exec(input);
  const formula = (delimited?.[2] ?? input).trim();
  if (!formula || /[\r\n$]/u.test(formula)) return null;

  return formula.split(/(\s+(?:或者|或)\s+)/u).map((part, i) => ({
    value: part,
    math: i % 2 === 0,
  }));
}
