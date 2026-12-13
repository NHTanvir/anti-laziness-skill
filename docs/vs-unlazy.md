# anti-laziness-skill vs unlazy

[unlazy](https://github.com/Leonxlnx/unlazy) by Leonxlnx is a popular anti-laziness skill (MIT, JavaScript). Both projects try to stop coding agents from cutting corners. They take different routes. Facts about unlazy below are from its README and issue tracker as checked on 2026-12-13.

## How unlazy works

- A **Depth Tree** method splits work N layers deep and gives every leaf the full time budget of the whole task, so effort multiplies with depth (`/unlazy tree 5 …`).
- A `GATES.md` acceptance ledger with `CHECK:` / `EXPECT:` / `EVIDENCE:` lines, run by `gate-check.mjs`.
- An approval store in `~/.unlazy/approved`, bound to the working directory, shell, timeout and full `PATH`, plus a Stop hook.
- The gate contract covers SHA-256 definition digests, regex workers and ownership leases.

## How anti-laziness-skill works

- `antilazy scan` checks the **code diff** with 10 line rules (placeholders, skipped or deleted tests, lost assertions, swallowed failures, suppressions, empty catches, stubs, TODOs, truncation).
- `DONE.md` items are `RUN:` (a command) or `MANUAL:` (quoted evidence). `antilazy check --run` runs only commands allowed by a committed `antilazy.config.json`.
- One implementation pass plus at most `maxFixRounds` (default 3) fix rounds.

## Where unlazy is stronger

- **Tamper resistance.** Definition digests and approval binding make it harder for an agent to quietly change what a gate checks. `DONE.md` is plain text; you rely on PR review to catch edits.
- **Long multi-agent runs.** Ownership leases and the Depth Tree are built for splitting large work across agents. This project does no orchestration on purpose.

## Where anti-laziness-skill is different

- **It reads the code.** unlazy lints the ledger, not the diff; its own issue #43 asks for flagging `>/dev/null` and `2>&1` in `CHECK:` lines. Here the `swallowed-failure` rule looks for those patterns in scripts and CI files in the diff itself.
- **Same result on every machine.** The allowlist is a committed file, not a per-machine approval tied to `PATH` and shell. unlazy issue #36 describes approvals that stop matching after the resolved working directory changes; a committed allowlist does not have that class of problem.
- **Smaller.** The skill is about 650 words; unlazy's `SKILL.md` is 1,529 words.
- **Linear cost.** No depth multiplier.
- **Versioned.** A semver changelog; unlazy has no GitHub releases and its README says to pin an exact commit.

## Which to use

Use unlazy when you want the Depth Tree method and a cryptographically bound gate ledger for long, possibly adversarial multi-agent runs. Use anti-laziness-skill when you want a fast, deterministic check for placeholder code, skipped tests and unproven "done" that runs the same in any repo, hook or CI job. Nothing stops you from running `antilazy scan` alongside unlazy.
