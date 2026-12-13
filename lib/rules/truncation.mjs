import { commentText } from '../langs.mjs';

export default {
  id: 'truncation',
  severity: 'low',
  description: 'comment that is only "..." (code cut off)',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    return added
      .filter((l) => {
        const c = commentText(l.text, lang);
        return c !== null && /^[[(]?(\.{3,}|…)[\])]?$/.test(c);
      })
      .map((l) => ({ line: l.line, message: 'truncation marker: code may have been cut', snippet: l.text }));
  },
};
