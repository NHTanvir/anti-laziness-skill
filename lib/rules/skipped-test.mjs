const SKIP = [
  /\b(it|test|describe|context|suite|specify)\.(skip|only)\s*\(/,
  /\b(xit|xdescribe|xtest|xcontext|xspecify|fit|fdescribe)\s*\(/,
  /@pytest\.mark\.(skip|skipif)\b/,
  /\bpytest\.skip\s*\(/,
  /@unittest\.(skip|skipIf|skipUnless)\b/,
  /\bt\.Skip(Now|f)?\s*\(/,
  /@(Disabled|Ignore)\b/,
  /\{\s*skip:\s*true\s*\}/,
];

export default {
  id: 'skipped-test',
  severity: 'high',
  description: 'test skipped or focused (.only hides the rest)',
  test(_file, added, _removed, lang) {
    if (!lang.code) return [];
    return added
      .filter((l) => SKIP.some((re) => re.test(l.text)))
      .map((l) => ({ line: l.line, message: /\.only|\bf(it|describe)\s*\(/.test(l.text) ? 'focused test silently skips all others' : 'test is skipped', snippet: l.text }));
  },
};
