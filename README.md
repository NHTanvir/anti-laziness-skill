# anti-laziness-skill: catch lazy AI code changes and fake "done" in Claude Code, Codex and CI

Catch "// rest of the code remains the same", skipped tests and fake "done" in the diff — then make the agent prove each acceptance item.

```bash
npx skills add NHTanvir/anti-laziness-skill
npx anti-laziness-skill scan --base main          # diff check
npx anti-laziness-skill check DONE.md --run        # allowlisted RUN: items only
```

`anti-laziness-skill` is two things:

1. **An agent skill** (`skills/anti-laziness/SKILL.md`, about 650 words) that tells Claude Code, Codex CLI or any skill-aware agent to write a `DONE.md` contract first, implement fully, scan its own diff and prove each item before saying "done".
2. **A zero-dependency CLI** (`antilazy`, Node 22+) that does the scanning and checking, so the same guard runs on your laptop, in a pre-commit hook, in CI and in a Claude Code Stop hook.

## What it catches

`antilazy scan` reads the added and removed lines of a git diff and applies 10 line-pattern rules. No AST, no LLM — every finding points at a line and a rule you can read.

| Rule | Severity | Example it flags |
| --- | --- | --- |
| `placeholder` | medium | `// ... rest of the code remains the same`, `# existing code here` |
| `todo` | low | new `// TODO: handle errors` |
| `not-implemented` | high | `throw new Error('Not implemented')`, `raise NotImplementedError`, `todo!()` |
| `skipped-test` | high | `it.skip`, `xit`, `describe.only`, `@pytest.mark.skip`, `t.Skip(` |
| `deleted-test` | high | a deleted `*.test.js`, `test_*.py`, `*_test.go` file |
| `fewer-assertions` | high | a test file that loses more assertions than it gains |
| `swallowed-failure` | high | `npm test \|\| true`, `>/dev/null 2>&1`, `continue-on-error: true`, `set +e` |
| `suppression` | medium | new `@ts-ignore`, `eslint-disable`, `# type: ignore`, `# noqa` |
| `empty-catch` | medium | `catch (e) {}`, `.catch(() => {})`, `except: pass` |
| `truncation` | low | a comment that is only `// ...` |

`swallowed-failure` only looks at shell scripts, CI YAML, JSON, TOML, Makefiles and Dockerfiles, so `x || true` in JavaScript logic is not flagged. Markdown and other prose files are not scanned.

## Install

```bash
# the skill, for agents that support skills
npx skills add NHTanvir/anti-laziness-skill

# the CLI, per project
npm install --save-dev anti-laziness-skill
```

Or copy `skills/anti-laziness/` into your agent's skills folder (for Claude Code: `.claude/skills/anti-laziness/`).

## Usage

### Scan a diff

```bash
antilazy scan                      # working tree + untracked files vs merge-base with main
antilazy scan --base origin/main   # any git ref
git diff --cached | antilazy scan --stdin
antilazy scan --format github --fail-on medium
antilazy scan --rules skipped-test,deleted-test --ignore "vendor/**"
antilazy rules                     # list the rules
```

Exit codes: `0` nothing at or above `--fail-on` (default `high`), `1` findings, `2` usage or setup error.

### Prove a task is done

```bash
antilazy init                  # writes DONE.md and antilazy.config.json; never overwrites
antilazy check DONE.md         # report unmet items
antilazy check DONE.md --run   # run allowlisted RUN: items and record evidence
```

`DONE.md`:

```markdown
# Done: add --json flag

- [ ] D1: unit tests pass
  RUN: npm test
- [ ] D2: README documents --json
  MANUAL: quote the README line
```

An item is met only when it is checked **and** has an `EVIDENCE:` line; a `RUN:` item also needs its last run to have exited 0. A checked box with no evidence is reported as unmet — that is the "fake done" case.

`--run` executes a `RUN:` command only when it starts with a prefix in `antilazy.config.json`, and never when it contains shell operators (`;`, `&`, `|`, `` ` ``, `<`, `>`, `$(`). Each command has a timeout (`--timeout`, default 300000 ms). It writes the result under the item:

```markdown
- [x] D1: unit tests pass
  RUN: npm test
  EVIDENCE: exit 0 · 2140 ms · 2026-12-13T09:30:00Z
```

### Config

`antilazy.config.json` is committed and reviewed like code, so every laptop and CI run behaves the same:

```json
{
  "allow": ["npm test", "npx vitest run", "pytest", "go test ./..."],
  "maxFixRounds": 3,
  "failOn": "high",
  "ignore": []
}
```

`maxFixRounds` is read by the skill: the agent stops after that many verify-and-fix rounds and reports what is still unmet.

### Hooks and CI

- Pre-commit: [`examples/pre-commit`](examples/pre-commit)
- GitHub Actions with PR annotations: [`examples/github-action.yml`](examples/github-action.yml)
- Claude Code Stop hook (blocks "I'm done" while high findings remain): [`examples/claude-stop-hook.json`](examples/claude-stop-hook.json)

## Comparison

| | anti-laziness-skill | [unlazy](https://github.com/Leonxlnx/unlazy) |
| --- | --- | --- |
| Checks the code diff | Yes, 10 line rules | No, it lints the gate ledger |
| Done contract | `DONE.md` with `RUN:` / `MANUAL:` | `GATES.md` with `CHECK:` / `EXPECT:` / `EVIDENCE:` |
| Who may run commands | Committed allowlist in the repo | Per-machine approval store in `~/.unlazy/approved` |
| Cost | One pass plus at most `maxFixRounds` fix rounds | Effort multiplies with Depth Tree depth |
| Tamper resistance | Plain text; an agent could edit `DONE.md` | Stronger: definition digests and approval binding |
| Releases | Semver changelog | No releases; README says to pin a commit |

Pick unlazy when you want its Depth Tree method and a cryptographically bound gate ledger for long multi-agent runs. Pick this when you want a fast, deterministic guard for placeholder code, skipped tests and unproven "done" in any repo or CI. More detail: [docs/vs-unlazy.md](docs/vs-unlazy.md).

## Limits

- Line patterns only: a determined agent can write lazy code no pattern matches, and an unusual comment can trigger a false positive. Use `--ignore`, `--rules` or `--fail-on` to tune.
- `DONE.md` is not signed. The checker proves commands ran; it cannot stop an agent from editing the file by hand. Review it in the PR.
- No live-model evaluation has been run yet (not yet run), so there are no numbers on how much the skill changes agent behaviour.

## FAQ

See [docs/faq.md](docs/faq.md):

- Why does my AI agent write "// rest of the code remains the same"?
- How do I stop Claude Code from skipping or deleting tests?
- How do I make an AI agent prove a task is done?
- How do I detect `|| true` and other swallowed failures in CI?
- How do I run antilazy as a pre-commit hook?

## License

MIT © 2026 NHTanvir
