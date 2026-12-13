import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const CONFIG_FILE = 'antilazy.config.json';
export const DEFAULTS = Object.freeze({ allow: [], maxFixRounds: 3, failOn: 'high', ignore: [] });
const SHELL_META = /[;&|`<>\r\n]|\$\(/;

export function loadConfig(cwd) {
  const path = join(cwd, CONFIG_FILE);
  if (!existsSync(path)) return { ...DEFAULTS };
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`${CONFIG_FILE}: invalid JSON (${err.message})`);
  }
  const cfg = { ...DEFAULTS, ...data };
  for (const key of ['allow', 'ignore']) {
    if (!Array.isArray(cfg[key]) || !cfg[key].every((v) => typeof v === 'string')) {
      throw new Error(`${CONFIG_FILE}: "${key}" must be an array of strings`);
    }
  }
  if (!['low', 'medium', 'high'].includes(cfg.failOn)) throw new Error(`${CONFIG_FILE}: "failOn" must be low, medium or high`);
  if (!Number.isInteger(cfg.maxFixRounds) || cfg.maxFixRounds < 0) throw new Error(`${CONFIG_FILE}: "maxFixRounds" must be a whole number`);
  return cfg;
}

export function isAllowed(command, allow) {
  const cmd = command.trim().replace(/\s+/g, ' ');
  if (!cmd) return { ok: false, reason: 'empty command' };
  if (SHELL_META.test(cmd)) return { ok: false, reason: 'shell operators (; & | ` < > $() are never run' };
  const hit = allow.some((p) => {
    const prefix = p.trim().replace(/\s+/g, ' ');
    return prefix && (cmd === prefix || cmd.startsWith(`${prefix} `));
  });
  return hit ? { ok: true } : { ok: false, reason: `not in "allow" of ${CONFIG_FILE}` };
}
