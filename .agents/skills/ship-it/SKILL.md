---
name: ship-it
description: Take completed work on a branch (or a batch of branches/worktrees) all the way from local verification through PR creation, CI and CodeRabbit handholding, squash-merging, and branch/worktree cleanup. Use when the user says "ship it", "ship this", "land this", "pr to completion", "open PR, handhold, and merge", or wants to take ready changes end-to-end to merged.
---

Drive ready changes from local working tree to **merged on `beta` and cleaned up**. This skill owns the **end-to-end shipping loop** — pre-flight audit, real-app verification, orchestrating `open-pr` and `handhold-pr`, merging, and post-merge cleanup. It delegates commit/PR mechanics to **`open-pr`** and CI/CodeRabbit loops to **`handhold-pr`** rather than duplicating them.

## 1. Pre-flight check

- Confirm you are on a feature branch off `beta` (or another base the user explicitly named). Never ship directly from `beta` unless the user explicitly asked to push to `beta`.
- If the work resolves a GitHub issue, check for existing open PRs first (`gh pr list --search "<issue#>"`) so you don't duplicate or supersede a PR already in review.
- Audit `git status` and `git diff <base>...HEAD` against `AGENTS.md`:
  - Remove stray edits (`package.json`, `project.json`, unused dependencies or catalog entries, debug files).
  - Drop tautological, mock-config, or unnecessary unit specs (don't keep tests that only assert forwarded config).
  - Avoid explanatory inline comments for small changes — put the _why_ in the commit message and PR description instead.
  - If changes span unrelated concerns or packages, flag it and split into focused branches before shipping.

## 2. Verify locally before opening the PR

- Run formatting, tests, and build for affected packages (`nx test <pkg>`, `nx build <pkg>`, `prettier --check <files>`).
- For runtime, compiler, HMR, SSR, or build-output changes, validate against a real app (`analog-app` or the issue reproduction) rather than unit tests alone.
  - After rebuilding a workspace package (`nx build <pkg>`), run `pnpm install` before testing downstream workspace apps so `node_modules/@analogjs/<pkg>` reflects the fresh `dist/`.
- If anything fails, fix it before pushing. Say plainly if something couldn't be verified locally.

## 3. Commit, push, and open the PR

- Follow the **`open-pr`** skill:
  - Separate multi-phase work into clean, logical conventional commits rather than one sprawling commit when appropriate.
  - Never add co-author trailers or AI "Generated with ..." footers to commits or PR bodies.
  - Target `beta` by default, fill out `.github/PULL_REQUEST_TEMPLATE.md` with **Squash merge** checked, and use cross-repo issue references (`Closes analogjs/analog#<n>`).
- If the user explicitly invoked `ship-it` (or "open PR, handhold, and merge"), proceed directly without stopping to confirm the PR title unless the scope or base branch is ambiguous.

## 4. Handhold CI and CodeRabbit

- Follow the **`handhold-pr`** skill to watch checks, diagnose real failures from job logs, re-run single Nx DTE flakes once, and triage CodeRabbit's review comments.
- Keep triage fast and low-friction:
  - Fix validated **major** bugs directly in a focused follow-up commit and re-verify.
  - Dismiss or push back on clear false positives and config-test nitpicks (`AGENTS.md` / `handhold-pr` rules) with a brief factual reply.
  - For judgment calls (scope, API shape, or keeping vs. dismissing borderline findings), pause and present a **numbered one-line decision list** so the user can respond tersely (e.g. `1. keep 2. dismiss 3. fix`).
- **Build/test/lint vs. E2E:** Never merge while build, unit tests, or lint fail. If build, tests, and lint are green and only an unrelated or known-flaky E2E job is failing, report the exact failure — proceed to merge only if the user already authorized skipping E2E or confirms.

## 5. Merge

- Confirm before merging unless the user already authorized merging in this session (e.g. `"ship it"`, `"handhold and merge"`).
- Default to squash merge and remote branch deletion:
  `gh pr merge <n> --squash --delete-branch`
- **Non-default base branches:** GitHub only auto-closes `Closes` issues when merging into the default branch (`beta`). When shipping to `main`, `2.x`, or another branch, manually close resolved issues with a comment linking the merged PR.

## 6. Post-merge cleanup and report

- Stop any dev servers or background processes started during validation.
- Clean up merged local branches and temporary worktrees (`git worktree remove <path>`, `git branch -d <branch>`).
- If review surfaced deferred follow-ups the user wants tracked, draft/file GitHub issues (use plain descriptive titles — no `feat:`/`fix:` conventional-commit prefixes on issue titles).
- Report a concise final summary:
  - PR URL and merge commit (or current blocker if stopped early)
  - Verification run locally + final `gh pr checks` state
  - One-line disposition per CI failure and CodeRabbit finding
  - Cleaned-up branches/worktrees and any follow-up issues created

## Shipping multiple PRs in a batch

When shipping a batch of branches or worktrees together:

- Open and track all PRs in a single compact status table (`PR`, `Scope`, `CI`, `CodeRabbit`, `Status`).
- Merge each PR as soon as it is ready rather than blocking the whole batch on one slow or conflicted PR.
- Clean up all merged worktrees and branches together once the batch lands.

## Notes

- Don't force-push, rewrite shared history, or merge with failing build/test/lint checks without explicit approval.
- Keep outward-facing comments (PR replies, issue closures) short, factual, and free of filler or AI-generated footers.
