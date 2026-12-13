import { commentText } from '../langs.mjs';

const PATTERNS = [
  /\b(rest|remainder) of (the )?(code|file|function|implementation|class|component|method|module|logic)\b/i,
  /\b(remains?|stays?|kept|left) (the )?(same|unchanged|as is|as before)\b/i,
  /^(\.{3}|…)?\s*(existing|previous|original|unchanged|other) (code|logic|implementation|methods|functions|imports)( (here|unchanged|as before|goes here))?\s*(\.{3}|…)?$/i,
  /\bsame as (before|above|original|previous)\b/i,
  /\b(your|actual|real) (code|logic|implementation) (goes )?here\b/i,
  /(\.{3}|…)\s*(rest|remaining|more|other)\b/i,
];

export default {
  id: 'placeholder',
  severity: 'medium',
  description: 'placeholder comment stands in for real code',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    return added
      .map((l) => ({ l, c: commentText(l.text, lang) }))
      .filter(({ c }) => c && PATTERNS.some((re) => re.test(c)))
      .map(({ l }) => ({ line: l.line, message: 'placeholder comment instead of the real code', snippet: l.text }));
  },
};
