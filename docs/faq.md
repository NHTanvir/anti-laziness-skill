# FAQ

## Why does my AI agent write "// rest of the code remains the same"?

Models are trained to keep answers short, and rewriting a long file costs output tokens. When an agent rewrites a whole file instead of editing part of it, it sometimes replaces unchanged code with a comment such as `// ... rest of the code remains the same` or `# existing code here`. If that file is saved, the code is gone.

The `anti-laziness` skill tells the agent to edit only the part that changes and never stand in a comment for code. `antilazy scan` catches the slip anyway: the `placeholder` rule flags those comments, and the `truncation` rule flags comments that are only `// ...`.

## How do I stop Claude Code from skipping or deleting tests?

Install the skill so the agent knows the rule, then enforce it:

```bash
antilazy scan --rules skipped-test,deleted-test,fewer-assertions
```

- `skipped-test` flags `it.skip`, `xit`, `.only`, `@pytest.mark.skip`, `@unittest.skip`, `t.Skip(`, `@Disabled`.
- `deleted-test` flags a removed test file.
- `fewer-assertions` flags a test file that loses more assertion lines than it gains.

All three are `high`, so the default `--fail-on high` fails the run. Add [`examples/claude-stop-hook.json`](../examples/claude-stop-hook.json) to `.claude/settings.json` so Claude Code cannot stop while they remain.

## How do I make an AI agent prove a task is done?

Give it a contract it cannot satisfy with words alone. `antilazy init` writes a `DONE.md`:

```markdown
- [ ] D1: unit tests pass
  RUN: npm test
```

`antilazy check DONE.md --run` runs each allowlisted `RUN:` command and writes `EVIDENCE: exit 0 · 2140 ms · <UTC time>`. `antilazy check DONE.md` reports any item that is unchecked, checked without evidence, or whose last run failed, and exits 1. The skill tells the agent never to say "done" unless that check exits 0.

## How do I detect `|| true` and other swallowed failures in CI?

The `swallowed-failure` rule scans added lines in shell scripts, workflow YAML, `package.json`, TOML, Makefiles and Dockerfiles for:

- `|| true`, `|| :`, `|| exit 0`
- `>/dev/null 2>&1`, `2>/dev/null`, `&>/dev/null`
- `continue-on-error: true`
- `set +e`
- `--passWithNoTests`
- PowerShell `| Out-Null`, `$null =`, `-ErrorAction SilentlyContinue`

Run it on every pull request with [`examples/github-action.yml`](../examples/github-action.yml); findings show up as annotations on the PR.

## How do I run antilazy as a pre-commit hook?

```bash
npm install --save-dev anti-laziness-skill
cp node_modules/anti-laziness-skill/examples/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

The hook pipes the staged diff into `antilazy scan --stdin --fail-on high`. If you use the pre-commit framework or Husky, run the same command from there.
