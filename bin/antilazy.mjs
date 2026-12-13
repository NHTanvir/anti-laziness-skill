#!/usr/bin/env node
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { CONFIG_FILE, loadConfig } from '../lib/allow.mjs';
import { gitDiff, parseDiff } from '../lib/diff.mjs';
import { applyResults, parseDone, report, runItem } from '../lib/done.mjs';
import { formatDone, formatFindings } from '../lib/format.mjs';
import { failing, RULES, scan } from '../lib/rules/index.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version;

const HELP = `antilazy ${VERSION} — catch lazy AI code changes and prove tasks are done

Usage:
  antilazy scan [--base <ref>] [--stdin] [--format text|json|github]
                [--fail-on low|medium|high] [--rules id,id] [--ignore <glob>]...
  antilazy check [DONE.md] [--run] [--timeout <ms>] [--format text|json|github]
  antilazy init
  antilazy rules

Exit codes: 0 ok, 1 findings or unmet items, 2 usage or setup error.`;

const OPTIONS = {
  base: { type: 'string' },
  stdin: { type: 'boolean' },
  format: { type: 'string', default: 'text' },
  'fail-on': { type: 'string' },
  rules: { type: 'string' },
  ignore: { type: 'string', multiple: true },
  run: { type: 'boolean' },
  timeout: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' },
};

function readStdin() {
  return readFileSync(0, 'utf8');
}

function cmdScan(values, cwd) {
  const cfg = loadConfig(cwd);
  const failOn = values['fail-on'] ?? cfg.failOn;
  if (!['low', 'medium', 'high'].includes(failOn)) throw new Error('--fail-on must be low, medium or high');
  const rules = values.rules ? values.rules.split(',').map((s) => s.trim()) : undefined;
  const unknown = (rules ?? []).filter((id) => !RULES.some((r) => r.id === id));
  if (unknown.length) throw new Error(`unknown rule(s): ${unknown.join(', ')}`);
  const files = values.stdin ? parseDiff(readStdin()) : gitDiff(cwd, values.base);
  const findings = scan(files, { rules, ignore: [...cfg.ignore, ...(values.ignore ?? [])] });
  const failed = failing(findings, failOn).length;
  process.stdout.write(formatFindings(findings, values.format, { failed }));
  return failed ? 1 : 0;
}

function cmdCheck(values, positionals, cwd) {
  const file = positionals[0] ?? 'DONE.md';
  const path = join(cwd, file);
  if (!existsSync(path)) throw new Error(`${file} not found — run "antilazy init" to create one`);
  let parsed = parseDone(readFileSync(path, 'utf8'));
  if (!parsed.items.length) throw new Error(`${file} has no "- [ ] ID: ..." items`);
  if (values.run) {
    const cfg = loadConfig(cwd);
    const timeout = values.timeout ? Number(values.timeout) : 300000;
    if (!Number.isFinite(timeout) || timeout <= 0) throw new Error('--timeout must be a positive number of milliseconds');
    const results = new Map();
    for (const item of parsed.items.filter((it) => it.run)) {
      const r = runItem(item, { allow: cfg.allow, timeout, cwd });
      results.set(item.id, r);
      if (r.refused) process.stderr.write(`refused ${item.id}: "${item.run}" — ${r.reason}\n`);
      else if (!r.ok) process.stderr.write(`failed ${item.id}: ${r.evidence}\n${r.output.trim().split('\n').slice(-20).join('\n')}\n`);
    }
    writeFileSync(path, applyResults(parsed, results));
    parsed = parseDone(readFileSync(path, 'utf8'));
    const rep = report(file, parsed);
    for (const it of rep.items) {
      if (results.get(it.id)?.refused) [it.met, it.reason] = [false, `command refused: ${results.get(it.id).reason}`];
    }
    rep.met = rep.items.filter((i) => i.met).length;
    process.stdout.write(formatDone(rep, values.format));
    return rep.met === rep.items.length ? 0 : 1;
  }
  const rep = report(file, parsed);
  process.stdout.write(formatDone(rep, values.format));
  return rep.met === rep.items.length ? 0 : 1;
}

function cmdInit(cwd) {
  for (const name of ['DONE.md', CONFIG_FILE]) {
    const dest = join(cwd, name);
    if (existsSync(dest)) {
      process.stdout.write(`skip   ${name} (already exists)\n`);
    } else {
      copyFileSync(join(ROOT, 'templates', name), dest);
      process.stdout.write(`create ${name}\n`);
    }
  }
  return 0;
}

function main(argv, cwd) {
  try {
    const { values, positionals } = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true });
    if (values.version) {
      process.stdout.write(`${VERSION}\n`);
      return 0;
    }
    const [cmd, ...rest] = positionals;
    if (values.help || !cmd) {
      process.stdout.write(`${HELP}\n`);
      return values.help ? 0 : 2;
    }
    if (!['text', 'json', 'github'].includes(values.format)) throw new Error('--format must be text, json or github');
    if (cmd === 'scan') return cmdScan(values, cwd);
    if (cmd === 'check') return cmdCheck(values, rest, cwd);
    if (cmd === 'init') return cmdInit(cwd);
    if (cmd === 'rules') {
      process.stdout.write(`${RULES.map((r) => `${r.id.padEnd(18)} ${r.severity.padEnd(6)}  ${r.description}`).join('\n')}\n`);
      return 0;
    }
    throw new Error(`unknown command "${cmd}"`);
  } catch (err) {
    process.stderr.write(`antilazy: ${err.message}\n`);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2), process.cwd());
