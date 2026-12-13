const SAME_LINE = [
  /\bcatch\s*(\([^)]*\))?\s*\{\s*\}/,
  /\.catch\(\s*(\(\s*\w*\s*\)|\w+)\s*=>\s*(\{\s*\}|undefined|null)\s*\)/,
  /^\s*except\b[^:]*:\s*(pass|\.\.\.)\s*(#.*)?$/,
  /\brescue\b.*;\s*end\b/,
];
const OPEN = [/\bcatch\s*(\([^)]*\))?\s*\{\s*$/, /^\s*except\b[^:]*:\s*$/, /^\s*rescue\b.*$/];
const CLOSE = [/^\s*\}/, /^\s*(pass|\.\.\.)\s*$/, /^\s*end\s*$/];

export default {
  id: 'empty-catch',
  severity: 'medium',
  description: 'error caught and silently ignored',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    const out = [];
    added.forEach((l, i) => {
      if (SAME_LINE.some((re) => re.test(l.text))) {
        out.push({ line: l.line, message: 'empty catch swallows the error', snippet: l.text });
        return;
      }
      const next = added[i + 1];
      const k = OPEN.findIndex((re) => re.test(l.text));
      if (k !== -1 && next && next.line === l.line + 1 && CLOSE[k].test(next.text)) {
        out.push({ line: l.line, message: 'empty catch swallows the error', snippet: l.text });
      }
    });
    return out;
  },
};
