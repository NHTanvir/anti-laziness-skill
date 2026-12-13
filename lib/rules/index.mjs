import { langOf } from '../langs.mjs';
import deletedTest from './deleted-test.mjs';
import emptyCatch from './empty-catch.mjs';
import fewerAssertions from './fewer-assertions.mjs';
import notImplemented from './not-implemented.mjs';
import placeholder from './placeholder.mjs';
import skippedTest from './skipped-test.mjs';
import suppression from './suppression.mjs';
import swallowedFailure from './swallowed-failure.mjs';
import todo from './todo.mjs';
import truncation from './truncation.mjs';

export const RULES = [placeholder, todo, notImplemented, skippedTest, deletedTest, fewerAssertions, swallowedFailure, suppression, emptyCatch, truncation];
export const SEVERITY = { low: 1, medium: 2, high: 3 };

export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*' && glob[i + 1] === '*') {
      re += glob[i + 2] === '/' ? '(?:.*/)?' : '.*';
      i += glob[i + 2] === '/' ? 2 : 1;
    } else if (ch === '*') re += '[^/]*';
    else if (ch === '?') re += '[^/]';
    else re += ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

export function scan(files, { rules, ignore = [] } = {}) {
  const active = rules?.length ? RULES.filter((r) => rules.includes(r.id)) : RULES;
  const ignores = ignore.map(globToRegExp);
  const findings = [];
  for (const file of files) {
    const path = file.path.replace(/\\/g, '/');
    if (ignores.some((re) => re.test(path))) continue;
    const lang = langOf(file.status === 'deleted' ? file.oldPath || path : path);
    for (const rule of active) {
      for (const f of rule.test(file, file.added, file.removed, lang)) {
        findings.push({ rule: rule.id, severity: rule.severity, file: path, ...f });
      }
    }
  }
  return findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

export function failing(findings, failOn) {
  return findings.filter((f) => SEVERITY[f.severity] >= SEVERITY[failOn]);
}
