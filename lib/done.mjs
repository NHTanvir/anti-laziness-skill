import { spawnSync } from 'node:child_process';
import { isAllowed } from './allow.mjs';

const ITEM = /^(\s*)- \[([ xX])\] ([A-Za-z][\w-]*):\s*(.*)$/;
const FIELD = /^\s+(RUN|MANUAL|EVIDENCE):\s*(.*)$/;

export function parseDone(text) {
  const lines = text.split(/\r?\n/);
  const title = (lines.find((l) => l.startsWith('# ')) ?? '').slice(2).trim();
  const items = [];
  let cur = null;
  lines.forEach((line, i) => {
    const m = line.match(ITEM);
    if (m) {
      cur = { id: m[3], title: m[4].trim(), checked: m[2] !== ' ', line: i + 1, index: i, run: null, manual: null, evidence: null, runIndex: -1, evidenceIndex: -1 };
      items.push(cur);
      return;
    }
    const f = cur && line.match(FIELD);
    if (f) {
      if (f[1] === 'RUN') [cur.run, cur.runIndex] = [f[2].trim(), i];
      if (f[1] === 'MANUAL') [cur.manual, cur.runIndex] = [f[2].trim(), cur.runIndex === -1 ? i : cur.runIndex];
      if (f[1] === 'EVIDENCE') [cur.evidence, cur.evidenceIndex] = [f[2].trim(), i];
    } else if (line.trim() && !/^\s/.test(line)) {
      cur = null;
    }
  });
  return { title, items, lines };
}

export function judge(item) {
  if (!item.run && !item.manual) return 'item has no RUN: or MANUAL: line';
  if (!item.checked) return 'not checked';
  if (!item.evidence) return 'checked without an EVIDENCE: line';
  if (item.run && !/^exit 0\b/.test(item.evidence)) return `last run failed (${item.evidence})`;
  return null;
}

export function report(file, parsed) {
  const items = parsed.items.map((it) => {
    const reason = judge(it);
    return { id: it.id, title: it.title, line: it.line, run: it.run, manual: it.manual, evidence: it.evidence, met: !reason, reason };
  });
  return { file, title: parsed.title, items, met: items.filter((i) => i.met).length };
}

export function runItem(item, { allow, timeout = 300000, cwd = process.cwd(), now = () => new Date() }) {
  const verdict = isAllowed(item.run, allow);
  if (!verdict.ok) return { refused: true, reason: verdict.reason };
  const start = Date.now();
  const res = spawnSync(item.run, { cwd, shell: true, timeout, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
  const ms = Date.now() - start;
  const code = res.error?.code === 'ETIMEDOUT' || res.signal ? 'timeout' : res.status;
  const when = now()
    .toISOString()
    .replace(/\.\d{3}Z$/, 'Z');
  return { refused: false, ok: code === 0, evidence: `exit ${code} · ${ms} ms · ${when}`, output: `${res.stdout ?? ''}${res.stderr ?? ''}` };
}

export function applyResults(parsed, results) {
  const lines = [...parsed.lines];
  const ordered = parsed.items.filter((it) => results.has(it.id)).sort((a, b) => b.index - a.index);
  for (const it of ordered) {
    const r = results.get(it.id);
    if (r.refused) continue;
    lines[it.index] = lines[it.index].replace(/- \[[ xX]\]/, r.ok ? '- [x]' : '- [ ]');
    const indent = (lines[it.runIndex].match(/^\s*/) ?? ['  '])[0];
    const ev = `${indent}EVIDENCE: ${r.evidence}`;
    if (it.evidenceIndex !== -1) lines[it.evidenceIndex] = ev;
    else lines.splice(it.runIndex + 1, 0, ev);
  }
  return lines.join('\n');
}
