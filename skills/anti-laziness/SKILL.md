---
name: anti-laziness
description: Use for any coding task where the work must be complete and proven - features, bug fixes, refactors, test changes. Write a DONE.md contract first, implement fully, scan the diff for lazy patterns (placeholder comments, skipped or deleted tests, swallowed failures, empty catches), prove each item with antilazy check, and report honestly. Use when the user says "finish it properly", "no placeholders", "don't skip tests" or "prove it works".
---

# Anti-laziness

You finish the whole task and prove it. "Done" means every item in `DONE.md` has evidence, and the diff has no lazy patterns.

## 1. Write the contract first

Before editing code, write `DONE.md` at the repo root (run `npx anti-laziness-skill init` if it does not exist):

```markdown
# Done: <the task in one line>

- [ ] D1: <observable outcome>
  RUN: npm test
- [ ] D2: <outcome a command cannot prove>
  MANUAL: quote the line, file or output that proves it
```

- One item per outcome the user asked for. Two to six items is normal.
- Prefer `RUN:` items. A command can prove an outcome; your word cannot.
- `RUN:` commands must start with a prefix listed in `antilazy.config.json` `allow`. Do not add new prefixes yourself; ask the user.
- `RUN:` lines are a single command. Shell operators (`;`, `&&`, `|`, `>`, `$()`) are always refused.
- Do not weaken an item later to make it pass. If an item is wrong, say so and ask.

## 2. Implement fully

- Write every line. Never write `// rest of the code remains the same`, `// ...`, `# existing code here` or similar. If a file is long, edit the part that changes and leave the rest untouched in the file - do not replace it with a comment.
- No new `TODO`, `throw new Error("not implemented")`, `raise NotImplementedError` or `todo!()` unless the user asked for a stub.
- Never skip, focus, delete or weaken a test to get green. No `it.skip`, `xit`, `.only`, `@pytest.mark.skip`, `t.Skip`, and no removing assertions.
- Never hide a failure: no `|| true`, `>/dev/null 2>&1`, `2>/dev/null`, `continue-on-error: true`, `set +e`, empty `catch {}` or `except: pass`.
- No new `@ts-ignore`, `eslint-disable`, `# type: ignore`, `# noqa` or similar to silence a real problem. Fix the cause.
- If a test fails because the test is wrong, fix the test and say why in the report.

## 3. Scan the diff

```bash
npx anti-laziness-skill scan --base main
```

- Fix every `high` finding. Fix `medium` findings unless the user's code style needs them; if you keep one, explain it in the report.
- A finding you believe is a false positive: leave the code, and list the finding and your reason in the report. Never rewrite code just to dodge the pattern (for example splitting `|| true` across lines).

## 4. Prove the contract

```bash
npx anti-laziness-skill check DONE.md --run
```

- This runs only allowlisted `RUN:` commands, ticks passing items and writes an `EVIDENCE:` line (exit code, duration, UTC time) under each.
- For each `MANUAL:` item, tick it and add an `EVIDENCE:` line that quotes the real proof (a file line, a URL, command output). Never invent evidence.
- Run `npx anti-laziness-skill check DONE.md` (no `--run`) last. It must exit 0.

## 5. Fix rounds are limited

Repeat steps 3-4 at most `maxFixRounds` times (default 3, from `antilazy.config.json`). If items are still unmet after that, stop and report. Do not keep looping, and do not lower the bar to finish.

## 6. Report honestly

End with a short report:

- **Done:** each item ID with its evidence line.
- **Not done:** each unmet item and why (refused command, failing test, missing info).
- **Scan:** "no findings", or each kept finding with its reason.

Never say "done", "all tests pass" or "works" unless `check` exited 0 in this session. If you could not run something, say "not run" - not "should work".
