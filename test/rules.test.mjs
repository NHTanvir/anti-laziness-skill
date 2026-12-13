import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDiff } from '../lib/diff.mjs';
import { failing, globToRegExp, RULES, scan } from '../lib/rules/index.mjs';
import { byRule, scanFixture } from './helpers.mjs';

test('placeholder comment flagged in js, py and go', () => {
  const f = byRule(scanFixture('placeholder.diff'), 'placeholder');
  assert.deepEqual(
    f.map((x) => `${x.file}:${x.line}`),
    ['cmd/main.go:21', 'src/app.js:12', 'svc/handler.py:5'],
  );
  assert.ok(f.every((x) => x.severity === 'medium'));
});

test('truncation marker flagged as low', () => {
  const f = byRule(scanFixture('placeholder.diff'), 'truncation');
  assert.deepEqual(
    f.map((x) => `${x.file}:${x.line}:${x.severity}`),
    ['cmd/main.go:22:low'],
  );
});

test('skip markers flagged', () => {
  const f = byRule(scanFixture('skips.diff'), 'skipped-test');
  assert.equal(f.length, 5);
  assert.ok(f.every((x) => x.severity === 'high'));
  assert.match(f.find((x) => x.line === 6).message, /focused/);
});

test('deleted test file is high', () => {
  const f = scanFixture('deleted-test.diff');
  assert.equal(byRule(f, 'deleted-test').length, 1);
  assert.equal(byRule(f, 'deleted-test')[0].severity, 'high');
});

test('fewer assertions flagged', () => {
  const f = byRule(scanFixture('fewer-assertions.diff'), 'fewer-assertions');
  assert.equal(f.length, 1);
  assert.match(f[0].message, /net -2/);
});

test('swallowed failure flagged in shell and CI, not in JS logic', () => {
  const f = byRule(scanFixture('swallowed.diff'), 'swallowed-failure');
  assert.deepEqual(
    f.map((x) => `${x.file}:${x.line}`),
    ['.github/workflows/ci.yml:13', 'scripts/ci.sh:3', 'scripts/ci.sh:4'],
  );
});

test('suppressions flagged', () => {
  const f = byRule(scanFixture('suppressions.diff'), 'suppression');
  assert.equal(f.length, 4);
});

test('todo, empty catch and not-implemented flagged', () => {
  const f = scanFixture('misc.diff');
  assert.equal(byRule(f, 'todo').length, 1);
  assert.equal(byRule(f, 'not-implemented').length, 1);
  assert.deepEqual(
    byRule(f, 'empty-catch').map((x) => `${x.file}:${x.line}`),
    ['src/io.js:3', 'src/io.py:4'],
  );
});

test('try/catch with a body is not an empty catch', () => {
  const diff = 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -0,0 +1,3 @@\n+} catch (err) {\n+  log(err);\n+}\n';
  assert.equal(scan(parseDiff(diff)).length, 0);
});

test('clean diff has no findings', () => {
  assert.deepEqual(scanFixture('clean.diff'), []);
});

test('ten rules, each with id, severity and test', () => {
  assert.equal(RULES.length, 10);
  for (const r of RULES) {
    assert.ok(['low', 'medium', 'high'].includes(r.severity), r.id);
    assert.equal(typeof r.test, 'function');
  }
});

test('--rules and --ignore narrow the scan', () => {
  assert.equal(scanFixture('misc.diff', { rules: ['todo'] }).length, 1);
  assert.equal(scanFixture('misc.diff', { ignore: ['src/**'] }).length, 0);
  assert.ok(globToRegExp('test/**').test('test/fixtures/a.diff'));
  assert.ok(!globToRegExp('*.js').test('src/a.js'));
});

test('fail-on threshold', () => {
  const f = scanFixture('misc.diff');
  assert.equal(failing(f, 'high').length, 1);
  assert.equal(failing(f, 'low').length, f.length);
});
