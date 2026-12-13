# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-13

### Added

- `antilazy scan`: checks added and removed lines of a git diff (or a diff on stdin) with 10 line-pattern rules: placeholder comments, new TODOs, "not implemented" stubs, skipped or focused tests, deleted test files, fewer assertions, swallowed failures, lint/type suppressions, empty catch blocks and truncation markers.
- Output as text, JSON or GitHub annotations, with `--fail-on`, `--rules` and `--ignore`.
- `antilazy check`: reads `DONE.md` items (`RUN:` or `MANUAL:`) and reports any item that is unchecked, checked without evidence, or whose last run failed.
- `antilazy check --run`: runs only `RUN:` commands allowed by `antilazy.config.json`, refuses shell operators, applies a timeout and writes an `EVIDENCE:` line (exit code, duration, UTC time).
- `antilazy init`: writes `DONE.md` and `antilazy.config.json` templates without overwriting existing files.
- The `anti-laziness` agent skill and examples for a pre-commit hook, a GitHub Actions workflow and a Claude Code Stop hook.
