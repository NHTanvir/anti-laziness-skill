import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDiff } from '../lib/diff.mjs';
import { scan } from '../lib/rules/index.mjs';

export const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures');

export function scanFixture(name, opts) {
  return scan(parseDiff(readFileSync(join(FIXTURES, 'diffs', name), 'utf8')), opts);
}

export const byRule = (findings, rule) => findings.filter((f) => f.rule === rule);
