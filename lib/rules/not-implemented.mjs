const PATTERNS = [
  /\b(throw|raise|panic)\b.*\bnot\s+(yet\s+)?implemented\b/i,
  /\braise\s+NotImplementedError\b/,
  /\bthrow\s+new\s+(NotImplementedException|NotImplementedError|UnsupportedOperationException)\s*\(\s*\)/,
  /\b(unimplemented|todo)!\s*\(/,
];

export default {
  id: 'not-implemented',
  severity: 'high',
  description: 'new "not implemented" stub',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    return added.filter((l) => PATTERNS.some((re) => re.test(l.text))).map((l) => ({ line: l.line, message: 'stub that throws "not implemented"', snippet: l.text }));
  },
};
