const SLASH = [
  'js',
  'mjs',
  'cjs',
  'jsx',
  'ts',
  'tsx',
  'mts',
  'cts',
  'go',
  'java',
  'kt',
  'kts',
  'scala',
  'swift',
  'c',
  'h',
  'cc',
  'cpp',
  'hpp',
  'cs',
  'rs',
  'dart',
  'php',
  'vue',
  'svelte',
];
const HASH = ['py', 'rb', 'sh', 'bash', 'zsh', 'yml', 'yaml', 'toml', 'r', 'pl', 'ps1', 'cfg', 'ini', 'tf'];
const DASH = ['sql', 'lua', 'hs'];
const SHELLISH = ['sh', 'bash', 'zsh', 'ps1', 'yml', 'yaml', 'toml', 'json', 'mk'];
const SHELL_NAMES = ['makefile', 'dockerfile', 'justfile', 'containerfile'];

const TEST_PATTERNS = [
  /\.(test|spec)\.[cm]?[jt]sx?$/,
  /(^|\/)__tests__\//,
  /(^|\/)tests?\//,
  /_test\.(go|py|rb|exs?)$/,
  /(^|\/)test_[^/]+\.py$/,
  /_spec\.rb$/,
  /(Test|Tests|Spec)\.(java|kt|cs|swift|scala)$/,
];

export function extOf(path) {
  const base = path.split('/').pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
}

export function langOf(path) {
  const ext = extOf(path);
  const base = (path.split('/').pop() ?? '').toLowerCase();
  const shell = SHELLISH.includes(ext) || SHELL_NAMES.includes(base);
  let comments = [];
  if (SLASH.includes(ext)) comments = ['//', '/*', '*'];
  else if (HASH.includes(ext) || SHELL_NAMES.includes(base)) comments = ['#'];
  else if (DASH.includes(ext)) comments = ['--'];
  if (ext === 'php') comments = ['//', '#', '/*', '*'];
  if (['html', 'xml', 'vue', 'svelte'].includes(ext)) comments = [...comments, '<!--'];
  const code = comments.length > 0;
  return { ext, code, shell, comments, test: isTestFile(path) };
}

export function isTestFile(path) {
  return TEST_PATTERNS.some((re) => re.test(path));
}

export function commentText(text, lang) {
  const trimmed = text.trim();
  for (const tok of lang.comments) {
    if (trimmed.startsWith(tok)) return stripComment(trimmed.slice(tok.length));
  }
  for (const tok of lang.comments) {
    if (tok === '*' || tok === '/*') continue;
    const idx = text.indexOf(` ${tok} `);
    if (idx !== -1 && !inString(text, idx)) return stripComment(text.slice(idx + tok.length + 2));
  }
  return null;
}

function stripComment(s) {
  return s
    .replace(/\*\/\s*$/, '')
    .replace(/-->\s*$/, '')
    .replace(/^[*/#!\s]+/, '')
    .trim();
}

function inString(text, idx) {
  const before = text.slice(0, idx);
  return ['"', "'", '`'].some((q) => (before.split(q).length - 1) % 2 === 1);
}
