const LEVEL = { high: 'error', medium: 'warning', low: 'notice' };

const escData = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escProp = (s) => escData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

export function counts(findings) {
  const c = { high: 0, medium: 0, low: 0 };
  for (const f of findings) c[f.severity]++;
  return c;
}

export function formatFindings(findings, format, { failed = 0 } = {}) {
  if (format === 'json') return `${JSON.stringify({ findings, counts: counts(findings), failed }, null, 2)}\n`;
  if (format === 'github') {
    return findings
      .map((f) => `::${LEVEL[f.severity]} file=${escProp(f.file)},line=${f.line},title=${escProp(`antilazy ${f.rule}`)}::${escData(f.message)}`)
      .join('\n')
      .concat(findings.length ? '\n' : '');
  }
  if (!findings.length) return 'antilazy: no lazy patterns found in the diff\n';
  const lines = findings.map((f) => {
    const head = `${f.file}:${f.line}  ${f.severity.padEnd(6)}  ${f.rule}  ${f.message}`;
    return f.snippet ? `${head}\n    ${f.snippet.trim().slice(0, 160)}` : head;
  });
  const c = counts(findings);
  lines.push('', `antilazy: ${findings.length} finding(s) — ${c.high} high, ${c.medium} medium, ${c.low} low; ${failed} at or above the fail level`);
  return `${lines.join('\n')}\n`;
}

export function formatDone(report, format) {
  if (format === 'json') return `${JSON.stringify(report, null, 2)}\n`;
  const out = [];
  for (const item of report.items) {
    const mark = item.met ? 'ok   ' : 'UNMET';
    const kind = item.run ? `RUN: ${item.run}` : `MANUAL: ${item.manual ?? '(no RUN or MANUAL line)'}`;
    if (format === 'github' && !item.met) {
      out.push(`::error file=${escProp(report.file)},line=${item.line},title=antilazy ${escProp(item.id)}::${escData(`${item.title} — ${item.reason}`)}`);
    } else if (format !== 'github') {
      out.push(`${mark}  ${item.id}: ${item.title}\n       ${kind}${item.met ? '' : `\n       why: ${item.reason}`}`);
    }
  }
  if (format !== 'github') out.push('', `antilazy: ${report.met}/${report.items.length} done items proven`);
  return `${out.join('\n')}\n`;
}
