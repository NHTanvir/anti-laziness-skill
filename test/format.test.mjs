import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatFindings } from '../lib/format.mjs';
import { scanFixture } from './helpers.mjs';

test('github format annotation lines', () => {
  const out = formatFindings(scanFixture('misc.diff'), 'github').trim().split('\n');
  assert.ok(out.includes('::error file=src/io.js,line=4,title=antilazy not-implemented::stub that throws "not implemented"'));
  assert.ok(out.some((l) => l.startsWith('::warning file=src/io.js,line=3,title=antilazy empty-catch::')));
  assert.ok(out.some((l) => l.startsWith('::notice file=src/io.js,line=2,title=antilazy todo::')));
});

test('github format escapes commas and colons in properties', () => {
  const out = formatFindings([{ rule: 'todo', severity: 'low', file: 'a,b:c.js', line: 1, message: '50%\nx' }], 'github');
  assert.equal(out, '::notice file=a%2Cb%3Ac.js,line=1,title=antilazy todo::50%25%0Ax\n');
});

test('json format has findings and counts', () => {
  const data = JSON.parse(formatFindings(scanFixture('misc.diff'), 'json'));
  assert.equal(data.counts.high, 1);
  assert.equal(data.findings.length, 4);
});

test('text format summarises', () => {
  assert.match(formatFindings([], 'text'), /no lazy patterns/);
  assert.match(formatFindings(scanFixture('misc.diff'), 'text', { failed: 1 }), /4 finding\(s\) — 1 high, 2 medium, 1 low; 1 at or above/);
});
