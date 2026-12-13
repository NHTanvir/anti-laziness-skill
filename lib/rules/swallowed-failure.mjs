const PATTERNS = [
  [/\|\|\s*(true|:|exit 0)\s*(["'`;)]|$)/, 'failure forced to success with || true'],
  [/>\s*\/dev\/null\s+2>&1|2>&1\s*>\s*\/dev\/null|&>\s*\/dev\/null|2>\s*\/dev\/null/, 'error output sent to /dev/null'],
  [/\bcontinue-on-error:\s*true\b/, 'CI step allowed to fail'],
  [/^\s*set\s+\+e\b/, 'shell exit-on-error turned off'],
  [/--passWithNoTests\b/, 'test run passes even with no tests'],
  [/\$null\s*=|\|\s*Out-Null|-ErrorAction\s+SilentlyContinue/i, 'PowerShell error hidden'],
];

export default {
  id: 'swallowed-failure',
  severity: 'high',
  description: 'command failure or its diagnostics swallowed',
  test(_file, added, _removed, lang) {
    if (!lang.shell) return [];
    const out = [];
    for (const l of added) {
      const hit = PATTERNS.find(([re]) => re.test(l.text));
      if (hit) out.push({ line: l.line, message: hit[1], snippet: l.text });
    }
    return out;
  },
};
