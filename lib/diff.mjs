import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export function parseDiff(text) {
  const files = [];
  let file = null;
  let oldLine = 0;
  let newLine = 0;
  const unquote = (p) => p.replace(/^"|"$/g, '').replace(/^[ab]\//, '');
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (line.startsWith('diff --git ')) {
      const m = line.match(/^diff --git (\S+|"[^"]+") (\S+|"[^"]+")$/);
      file = { path: m ? unquote(m[2]) : '', oldPath: m ? unquote(m[1]) : '', status: 'modified', binary: false, added: [], removed: [] };
      files.push(file);
      continue;
    }
    if (!file) continue;
    if (line.startsWith('new file mode')) file.status = 'added';
    else if (line.startsWith('deleted file mode')) file.status = 'deleted';
    else if (line.startsWith('rename to ')) file.status = 'renamed';
    else if (line.startsWith('Binary files ') || line.startsWith('GIT binary patch')) file.binary = true;
    else if (line.startsWith('--- ')) {
      if (line !== '--- /dev/null') file.oldPath = unquote(line.slice(4));
    } else if (line.startsWith('+++ ')) {
      if (line !== '+++ /dev/null') file.path = unquote(line.slice(4));
      else file.path = file.oldPath;
    } else if (line.startsWith('@@')) {
      const m = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (m) {
        oldLine = Number(m[1]);
        newLine = Number(m[2]);
      }
    } else if (line.startsWith('+')) {
      file.added.push({ line: newLine, text: line.slice(1) });
      newLine++;
    } else if (line.startsWith('-')) {
      file.removed.push({ line: oldLine, at: Math.max(newLine, 1), text: line.slice(1) });
      oldLine++;
    } else if (line.startsWith(' ')) {
      oldLine++;
      newLine++;
    }
  }
  return files.filter((f) => !f.binary && f.path);
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

export function defaultBase(cwd) {
  for (const ref of ['main', 'origin/main', 'master', 'origin/master']) {
    try {
      return git(['merge-base', 'HEAD', ref], cwd).trim();
    } catch {
      // try the next candidate
    }
  }
  return 'HEAD';
}

export function untrackedFiles(cwd) {
  const out = git(['ls-files', '--others', '--exclude-standard', '-z'], cwd);
  const files = [];
  for (const path of out.split('\0').filter(Boolean)) {
    let content;
    try {
      content = readFileSync(join(cwd, path));
    } catch {
      continue;
    }
    if (content.includes(0)) continue;
    const added = content
      .toString('utf8')
      .split('\n')
      .map((text, i) => ({ line: i + 1, text: text.replace(/\r$/, '') }));
    if (added.length && added[added.length - 1].text === '') added.pop();
    files.push({ path, oldPath: path, status: 'added', binary: false, added, removed: [] });
  }
  return files;
}

export function gitDiff(cwd, base) {
  const ref = base ?? defaultBase(cwd);
  const text = git(['diff', '--unified=0', '--no-color', '--no-ext-diff', '-M', ref], cwd);
  return [...parseDiff(text), ...untrackedFiles(cwd)];
}
