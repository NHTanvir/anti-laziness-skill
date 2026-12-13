const PATTERNS = [
  /@ts-(ignore|nocheck|expect-error)\b/,
  /\beslint-disable\b/,
  /\bbiome-ignore\b/,
  /#\s*type:\s*ignore\b/,
  /#\s*noqa\b/,
  /#\s*pylint:\s*disable\b/,
  /#\s*pyright:\s*ignore\b/,
  /\/\/\s*nolint\b/,
  /@SuppressWarnings\s*\(/,
  /#\[allow\(/,
  /\bphpcs:ignore\b/,
  /@phpstan-ignore/,
  /#\s*rubocop:disable\b/,
  /\b(istanbul|c8)\s+ignore\b/,
];

export default {
  id: 'suppression',
  severity: 'medium',
  description: 'new lint, type or coverage suppression',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    return added.filter((l) => PATTERNS.some((re) => re.test(l.text))).map((l) => ({ line: l.line, message: 'new lint/type suppression hides a problem', snippet: l.text }));
  },
};
