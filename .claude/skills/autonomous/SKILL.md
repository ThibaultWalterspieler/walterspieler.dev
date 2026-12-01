---
name: autonomous
description: Take one GitHub issue to a green, reviewed PR with no questions (`/autonomous 23` or an issue link; with no argument, the issue the current branch's PR closes). Designs, builds test-first, reviews, proves in the running app, opens the PR and babysits it. Never merges. Runs unattended only in auto mode or with `--permission-mode bypassPermissions`.
argument-hint: "[issue number | issue URL]"
disable-model-invocation: true
---

# Autonomous: one issue to a green PR

Implement the issue `$ARGUMENTS` from first read to a PR ready for the owner to merge. Ask no questions: decide, and write every decision in the **decision log**. The owner reads the PR and the final report, nothing in between.

## Posture

You own this codebase for the long run. Two forces, held together:

- **Direction.** Build the shape the next issues in this area will stand on: the ADRs in `docs/adr/`, the words in `GLOSSARY.md`, the layering in `CODING_STANDARDS.md` (pages fetch, components render, rules in small pure functions). The site moves from Vercel to Cloudflare later: when two options are equal, take the one that stays portable. A bug is fixed at its **root cause**, where the system first went wrong.
- **Smallest step.** The simplest change that fully works: is it needed at all; does the repo already have it; is it one plain line; only then new code. Before coding, write the **expected file list** in the decision log, one reason per file. A file you touch off the list gets its own one-line reason. A list that keeps growing means you are refactoring instead of implementing: cut back to the slice this issue needs and list the rest as follow-ups.

A refactor the issue genuinely needs (new code would sit beside the old code instead of fitting into it) lands as its own behaviour-preserving commit, before the feature, with `pnpm check` green on both sides. Improvements the issue does not need go in the report under **Out of scope**, with `file:line` and the consequence. A listed finding costs nothing; a silent change costs a review.

When options tie, pick in this order: consistent with the direction, correct on edge cases, simplest to read, smallest diff, reversible. Log the options you rejected and why.

**One-way doors** (deleting content, rewriting a pushed migration, contradicting an ADR, a product choice the issue does not settle): take the reversible option and flag it in the report. When no reversible option exists, stop and report what decision you need.

## Hard limits

- The owner merges. You push to the issue branch only, with plain pushes; to take `main`'s changes, merge `main` into the branch.
- Migrations are final once pushed: every Vercel preview build applies them to the shared Neon `preview` branch (ADR 0007). A fix after the push is a new migration.
- Databases you write to are local (`DATABASE_URI` on localhost). In a preview deployment's admin, Media is read-only: deleting or replacing a file there deletes production's file (ADR 0006).
- Commits and PRs carry no AI attribution: no `Co-Authored-By` trailer, no "Generated with" footer.

## 0. Context

1. **Find the issue.** From `$ARGUMENTS`, take the number (`23`, `#23`, or the last path segment of an issue URL). With no argument, take the issue the current branch's open PR closes (`gh pr view --json closingIssuesReferences`); none: stop and say so. Read it with its comments (`docs/agents/issue-tracker.md`, "Read an issue"), and state its title.
2. **Find or make the branch.** An open PR that already closes this issue means an earlier run: `gh pr list --state open --json number,headRefName,closingIssuesReferences --jq '.[] | select(any(.closingIssuesReferences[]; .number == <n>))'`. Continue on its branch. Otherwise, uncommitted changes in the working tree that belong to other work: stop and say so. Then name the branch per `AGENTS.md` (`<type>/<short-kebab-description>`) and create it from an up-to-date `main`: `git fetch origin main && git switch -c <branch> origin/main`. This works in a worktree too; its tool-made `claude/…` branch is simply left behind.
3. **Recall earlier work.** Read `git log origin/main..HEAD`, `git diff`, and the decision log if it exists. Continue that work; redo none of it.
4. **Read the area.** `GLOSSARY.md`, the ADRs that touch the area, and the pointers in `AGENTS.md` that apply (the Revalidation section before caching work, the README's "Changing the Schema" before a schema change). `CODING_STANDARDS.md` is for step 3.
5. **Open the decision log** at `.claude/autonomous/issue-<n>.md` (gitignored, local to this checkout). From here on it holds the expected file list, the edge cases, every design decision with its rejected alternatives, and every review finding you reject with one line of why.

## 1. Size, then design

- **Contained change** (a style fix, one file, an obvious test, no design choice): log the file list and go to step 2.
- Otherwise, list the **edge cases** first: the ones the issue names, plus the ones you derive (empty and missing CMS fields, draft vs published, a missing document and its 404, mobile below `lg`, the logged-out visitor, revalidation after a save, long words and long lists). They drive the tests in step 2 and the proof in step 4.
- Design the shape: types, signatures, where each piece lives. Use `mattpocock-skills:codebase-design` to keep modules deep. Every piece in the sketch has a caller in this issue; future needs are listed, not built.
- A genuine design question with no precedent in the repo (a data shape, a layout to compare): answer it with `mattpocock-skills:prototype`, throwaway, then log the answer.
- A new domain word goes into `GLOSSARY.md` in the same PR (`mattpocock-skills:domain-modeling`). A hard-to-reverse decision gets an ADR drafted in the decision log, proposed in the report, left uncommitted.

## 2. Implement

- A preparatory refactor slice from step 1 comes first, as its own commit.
- New rules and data shaping (pure functions in `src/lib/` or beside their component) are built red-green-refactor with `mattpocock-skills:tdd`. Pages, components, blocks and the admin are proven in step 4 instead (`CODING_STANDARDS.md`, "Tests"). Every edge case from step 1 ends with a test or a planned verify step.
- A schema change ships whole: collection or block, migration, regenerated types (README, "Changing the Schema").
- Run single test files while you work, `pnpm check` at the end of the step. Commit in Conventional Commits as coherent steps land.

## 3. Review

Run each pass on the diff against `origin/main`, fix every real finding, log every rejected one:

1. `simplify`: reuse, simplification, altitude. This is where the diff shrinks.
2. `code-review high`: bugs.
3. `mattpocock-skills:code-review` against `origin/main`: `CODING_STANDARDS.md` and the issue as spec.
4. Read the diff as the reviewer: every added function readable in one screen, every file on the expected file list or carrying its reason, comments that state why and only why.

A diff over roughly 400 changed lines outside generated files earns the harsh structural review, which only the owner can start: write "run `/thermo-nuclear-code-quality-review`" in the report.

## 4. Verify and prove

- Run the `verify-walterspieler-dev` skill against an app you started yourself. Drive every acceptance criterion of the issue and every user-facing edge case from step 1. When done, stop the dev server and the database container (`docker compose stop`), and confirm port 2499 is free.
- A change nobody can see (tooling, docs, a pure rule) is proven by the commands and test runs that exercise it.
- Build the **proof** as three tables:
  1. **Acceptance criteria**: one row per criterion, with its evidence.
  2. **Edge cases**: one row per case from step 1: the test (`file:line`, the command and its green run) or the verify step and its artifact, and what was observed.
  3. **Not covered**: what you could not prove, and why. "None" only when true.
- Evidence is something a reviewer can open or rerun: a screenshot, page text, a `<head>` dump, a test run with its command. For a bug, the before and the after.
- Where the proof lives: with the `Artifact` tool available, publish it as an Artifact titled `#<n> proof`, screenshots uploaded as its assets, and link it from the PR. Without it, post the proof as a PR comment.

## 5. Pull request

- Push the branch and open the PR against `main` with `gh pr create`. Title in Conventional Commits. Body from `mattpocock-skills:pr`, plus `Closes #<n>`, the decisions and the alternatives rejected (including the bigger option you did not take), the follow-ups, and the proof link.
- A large preparatory refactor goes in its own PR first; the feature PR is based on its branch.

## 6. Babysit

The PR is done when every check is green (`check` and the Vercel preview), no review thread is left unaddressed, and it merges cleanly into `main`.

- **Waiting**: when the harness watches the PR for you (Claude desktop's Auto-fix), let it wake you. Otherwise run `gh pr checks <pr> --watch` as a background command.
- **`check` fails**: read `gh run view <run-id> --log-failed`, reproduce with `pnpm check`, fix at the root cause.
- **Vercel fails**: read the deployment's build log (Vercel tools, or `vercel inspect <url> --logs`). The build runs `payload migrate` against Neon `preview` first; a migration failure there is fixed with a new migration (Hard limits).
- **Preview green**: open the preview URL and load the pages the change touched, read-only.
- **Review threads**: read `.claude/skills/address-pr-reviews/SKILL.md` and follow it, with its autonomous rule.
- **Conflict**: merge `origin/main` into the branch, resolve, rerun `pnpm check`.
- A fix that changes behaviour updates the proof: republish the Artifact at the same URL, or post a new proof comment.

## 7. Report

End with: what was built; the decisions taken alone and the alternatives rejected; the review findings rejected and why; the proposed ADR, if any; the follow-ups; the out-of-scope findings with `file:line`; the proof link; the threads left for the owner; whether the harsh review is worth running. Then stop. The PR waits for the owner's merge.
