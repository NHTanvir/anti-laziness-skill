import { commentText } from '../langs.mjs';

export default {
  id: 'todo',
  severity: 'low',
  description: 'new TODO / FIXME / HACK / XXX comment',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    return added
      .filter((l) => {
        const c = commentText(l.text, lang);
        return c && (/\b(TODO|FIXME|HACK)\b/i.test(c) || /\bXXX\b/.test(c));
      })
      .map((l) => ({ line: l.line, message: 'new TODO left in the change', snippet: l.text }));
  },
};
