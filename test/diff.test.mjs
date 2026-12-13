import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gitDiff, parseDiff } from '../lib/diff.mjs';

test('parses hunks, line numbers, binaries and deletions', () => {
  const files = parseDiff(
    [
      'diff --git a/a.js b/a.js',
      '--- a/a.js',
      '+++ b/a.js',
      '@@ -3,2 +3,1 @@',
      '-old1',
      '-old2',
      '+new1',
      'diff --git a/x.png b/x.png',
      'Binary files a/x.png and b/x.png differ',
      'diff --git a/t.test.js b/t.test.js',
      'deleted file mode 100644',
      '--- a/t.test.js',
      '+++ /dev/null',
    ].join('\r\n'),
  );
  assert.equal(files.length, 2);
  assert.deepEqual(files[0].added, [{ line: 3, text: 'new1' }]);
  assert.equal(files[0].removed[1].line, 4);
  assert.equal(files[1].status, 'deleted');
  assert.equal(files[1].path, 't.test.js');
});

test('gitDiff includes tracked changes and untracked files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'antilazy-git-'));
  const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'test');
  writeFileSync(join(dir, 'a.js'), 'one\n');
  git('add', '.');
  git('commit', '-q', '-m', 'init');
  writeFileSync(join(dir, 'a.js'), 'one\ntwo\n');
  writeFileSync(join(dir, 'b.py'), 'x = 1\n');
  const files = gitDiff(dir, 'HEAD');
  assert.deepEqual(
    files.map((f) => [f.path, f.status, f.added.length]),
    [
      ['a.js', 'modified', 1],
      ['b.py', 'added', 1],
    ],
  );
});
