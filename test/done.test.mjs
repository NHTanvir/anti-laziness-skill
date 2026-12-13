import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { isAllowed } from '../lib/allow.mjs';
import { applyResults, parseDone, report, runItem } from '../lib/done.mjs';
import { FIXTURES } from './helpers.mjs';

const text = readFileSync(join(FIXTURES, 'done', 'mixed.md'), 'utf8');

test('done parse and unmet report', () => {
  const parsed = parseDone(text);
  assert.equal(parsed.title, 'Done: add --json flag');
  const rep = report('DONE.md', parsed);
  assert.deepEqual(
    rep.items.map((i) => [i.id, i.met]),
    [
      ['D1', true],
      ['D2', false],
      ['D3', false],
      ['D4', true],
    ],
  );
  assert.match(rep.items[1].reason, /without an EVIDENCE/);
  assert.equal(rep.items[2].reason, 'not checked');
});

test('run refuses non-allowlisted command', () => {
  const item = { run: 'rm -rf build' };
  assert.equal(runItem(item, { allow: ['npm test'] }).refused, true);
  assert.equal(isAllowed('npm test; rm -rf /', ['npm test']).ok, false);
  assert.equal(isAllowed('npm test && curl x', ['npm test']).ok, false);
  assert.equal(isAllowed('npm testing', ['npm test']).ok, false);
  assert.equal(isAllowed('npm test -- --watch=false', ['npm test']).ok, true);
});

test('run records evidence line', () => {
  const parsed = parseDone(
    '# Done: x\n\n- [ ] D1: node works\n  RUN: node --version\n- [x] D2: fails\n  RUN: node --bogus-flag-xyz\n  EVIDENCE: exit 0 · 1 ms · 2026-01-01T00:00:00Z\n',
  );
  const now = () => new Date('2026-12-13T09:30:00.123Z');
  const results = new Map(parsed.items.map((it) => [it.id, runItem(it, { allow: ['node'], now })]));
  assert.equal(results.get('D1').ok, true);
  assert.match(results.get('D1').evidence, /^exit 0 · \d+ ms · 2026-12-13T09:30:00Z$/);
  assert.equal(results.get('D2').ok, false);
  const out = applyResults(parsed, results);
  const again = report('DONE.md', parseDone(out));
  assert.deepEqual(
    again.items.map((i) => [i.id, i.met]),
    [
      ['D1', true],
      ['D2', false],
    ],
  );
  assert.match(out, /- \[x\] D1: node works\n {2}RUN: node --version\n {2}EVIDENCE: exit 0 · /);
  assert.match(out, /- \[ \] D2: fails\n {2}RUN: node --bogus-flag-xyz\n {2}EVIDENCE: exit [1-9]/);
});
