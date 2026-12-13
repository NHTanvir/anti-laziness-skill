import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { FIXTURES } from './helpers.mjs';

const BIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'antilazy.mjs');
const run = (args, opts = {}) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', ...opts });

test('init never overwrites', () => {
  const dir = mkdtempSync(join(tmpdir(), 'antilazy-init-'));
  writeFileSync(join(dir, 'DONE.md'), 'mine\n');
  const r = run(['init'], { cwd: dir });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /skip {3}DONE\.md/);
  assert.match(r.stdout, /create antilazy\.config\.json/);
  assert.equal(readFileSync(join(dir, 'DONE.md'), 'utf8'), 'mine\n');
  assert.equal(JSON.parse(readFileSync(join(dir, 'antilazy.config.json'), 'utf8')).maxFixRounds, 3);
});

test('scan --stdin exits 1 on high findings and 0 on a clean diff', () => {
  const bad = run(['scan', '--stdin'], { input: readFileSync(join(FIXTURES, 'diffs', 'skips.diff')) });
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /skipped-test/);
  const clean = run(['scan', '--stdin'], { input: readFileSync(join(FIXTURES, 'diffs', 'clean.diff')) });
  assert.equal(clean.status, 0);
  const medium = run(['scan', '--stdin', '--fail-on', 'high'], { input: readFileSync(join(FIXTURES, 'diffs', 'suppressions.diff')) });
  assert.equal(medium.status, 0);
});

test('check --run refuses a command outside the allowlist and exits 1', () => {
  const dir = mkdtempSync(join(tmpdir(), 'antilazy-check-'));
  writeFileSync(join(dir, 'antilazy.config.json'), JSON.stringify({ allow: ['node --version'] }));
  writeFileSync(join(dir, 'DONE.md'), '# Done: t\n\n- [ ] D1: ok\n  RUN: node --version\n- [ ] D2: bad\n  RUN: node -e 1\n');
  const r = run(['check', '--run'], { cwd: dir });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /refused D2/);
  assert.match(readFileSync(join(dir, 'DONE.md'), 'utf8'), /- \[x\] D1: ok\n {2}RUN: node --version\n {2}EVIDENCE: exit 0/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['nope']).status, 2);
  assert.equal(run(['scan', '--format', 'xml', '--stdin'], { input: '' }).status, 2);
  assert.equal(run([]).status, 2);
});
