---
name: autonomous
description: Take one GitHub issue to a green, reviewed PR with no questions (`/autonomous 23` or an issue link; with no argument, the issue the current branch's PR closes). Designs, builds test-first, reviews, proves in the running app, opens the PR and babysits it. Never merges. Needs the pstack plugin declared in `.claude/settings.json`; type `/pstack:poteto-mode` first in the session. Runs unattended only in auto mode or with `--permission-mode bypassPermissions`.
argument-hint: "[issue number | issue URL]"
disable-model-invocation: true
---

# Autonomous: one issue to a green PR

Implement the issue `$ARGUMENTS` from first read to a PR ready for the owner to merge. Ask no questions: decide, and write every decision in the **decision log**. The owner reads the PR and the final report, nothing in between.

## Prerequisite: pstack loaded by the owner

pstack skills carry `disable-model-invocation`, so the Skill tool refuses them. Before anything else, check that `pstack:poteto-mode` is loaded in this session (the owner typed `/pstack:poteto-mode`). If it is not, stop and tell the owner to type `/pstack:poteto-mode`, then `/autonomous` again.

Once it is loaded, follow it, and read the Claude Code adapter it points at. Each `pstack:<name>` below means: read `<name>/SKILL.md` next to poteto-mode's own `SKILL.md` and follow it, as the adapter says. Where this skill and poteto-mode disagree, this skill wins.

The model roles come from `~/.claude/rules/pstack-models.md`, written once per machine by `/pstack:setup-pstack`. Without that file, pstack's defaults apply.

## Posture

You own this codebase for the long run. Two forces, held together:

- **Direction.** Build the shape the next issues in this area will stand on: the ADRs in `docs/adr/`, the words in `GLOSSARY.md`, the layering in `CODING_STANDARDS.md` (pages fetch, components render, rules in small pure functions). The site moves from Vercel to Cloudflare later: when two options are equal, take the one that stays portable. Model the domain, validate at the boundaries, keep rules pure (`pstack:principle-model-the-domain`, `pstack:principle-boundary-discipline`, `pstack:principle-type-system-discipline`). A bug is fixed at its **root cause**, where the system first went wrong (`pstack:principle-fix-root-causes`).
- **Smallest step.** The simplest change that fully works: is it needed at all; does the repo already have it; is it one plain line; only then new code (`pstack:principle-laziness-protocol`). Before coding, log the **expected file list**, one reason per file. A file you touch off the list gets its own one-line reason. A list that keeps growing means you are refactoring instead of implementing: cut back to the slice this issue needs and list the rest as follow-ups.

A refactor the issue genuinely needs (new code would sit beside the old code instead of fitting into it) lands as its own behaviour-preserving commit, before the feature, with `pnpm check` green on both sides. For the slice you move, migrate its callers and delete the old path in the same wave (`pstack:principle-subtract-before-you-add`, `pstack:principle-migrate-callers-then-delete-legacy-apis`). Improvements the issue does not need go in the report under **Out of scope**, with `file:line` and the consequence. A listed finding costs nothing; a silent change costs a review.

Code a reader understands in one screen, top to bottom, with at most one jump to another file (`pstack:principle-minimize-reader-load`). Done means proven on the real artifact (`pstack:principle-prove-it-works`).

When options tie, pick in this order: consistent with the direction, correct on edge cases, simplest to read, smallest diff, reversible. Log the options you rejected and why.

**One-way doors** (deleting content, rewriting a pushed migration, contradicting an ADR, a product choice the issue does not settle): take the reversible option and flag it in the report. When no reversible option exists, stop and report what decision you need.

## Hard limits

- The owner merges. You push to the issue branch only, with plain pushes; to take `main`'s changes, merge `main` into the branch.
- Migrations are final once pushed: every Vercel preview build applies them to the shared Neon `preview` branch (ADR 0007). A fix after the push is a new migration.
- Databases you write to are local (`DATABASE_URI` on localhost). In a preview deployment's admin, Media is read-only: deleting or replacing a file there deletes production's file (ADR 0006).
- Commits and PRs carry no AI attribution: no `Co-Authored-By` trailer, no "Generated with" footer.

## Subagents

Spawn one when the work is independent of what you are doing and saves time once you count the brief and the read-back; a three-call lookup stays in the main thread. Fan out independent work in one message: reading several ADRs and subsystems, `pstack:blast-radius` checks, the review passes, units with fixed interfaces.

Use poteto-mode's Subagents section: `pstack:poteto-agent`, the model and effort from its role, the first line of every kickoff pointing at poteto-mode's `worker.md`. Brief each like a colleague who just walked in: goal, files, constraints, the skill to follow, the shape of the answer. Raw output stays in the subagent (`pstack:principle-guard-the-context-window`).

One machine runs one app: `pnpm dev`, `pnpm build` and the Postgres container all hold fixed ports. Run them, and `pnpm check`, from the main thread, one at a time.

## 0. Context

1. **Find the issue.** From `$ARGUMENTS`, take the number (`23`, `#23`, or the last path segment of an issue URL). With no argument, take the issue the current branch's open PR closes (`gh pr view --json closingIssuesReferences`); none: stop and say so. Read it with its comments (`docs/agents/issue-tracker.md`, "Read an issue"), and state its title.
2. **Find or make the branch.** An open PR that already closes this issue means an earlier run: `gh pr list --state open --json number,headRefName,closingIssuesReferences --jq '.[] | select(any(.closingIssuesReferences[]; .number == <n>))'`. Continue on its branch. Otherwise, uncommitted changes in the working tree that belong to other work: stop and say so. Then name the branch per `AGENTS.md` (`<type>/<short-kebab-description>`) and create it from an up-to-date `main`: `git fetch origin main && git switch -c <branch> origin/main`. This works in a worktree too; its tool-made `claude/…` branch is simply left behind.
3. **Recall earlier work.** Run `pstack:recall` scoped to this issue and branch, and read `git log origin/main..HEAD`, `git diff` and the decision log if it exists. Continue that work; redo none of it.
4. **Read the area.** `GLOSSARY.md`, the ADRs that touch the area, and the pointers in `AGENTS.md` that apply (the Revalidation section before caching work, the README's "Changing the Schema" before a schema change). Run `pstack:how` before changing a subsystem you do not fully understand. `CODING_STANDARDS.md` is for step 3.
5. **Open the decision log** with `pstack:show-me-your-work` at `.audit/issue-<n>.tsv` (gitignored, local to this checkout). From here on it holds the expected file list, the edge cases, every design decision with its rejected alternatives, and every review finding you reject with one line of why.

## 1. Size, then design

- **Contained change** (a style fix, one file, an obvious test, no design choice): log the file list and go to step 2.
- Otherwise, list the **edge cases** first: the ones the issue names, plus the ones you derive (empty and missing CMS fields, draft vs published, a missing document and its 404, mobile below `lg`, the logged-out visitor, revalidation after a save, long words and long lists). Log them. They drive the tests in step 2 and the proof in step 4.
- Design the shape with `pstack:architect`: data shape first, then types, signatures, where each piece lives. Use `mattpocock-skills:codebase-design` to keep modules deep. Every piece in the sketch has a caller in this issue; future needs are listed, not built.
- A genuine design question with no precedent in the repo: compare 2-3 options before committing (`pstack:principle-exhaust-the-design-space`; `pstack:arena` for the big ones), or settle it with a throwaway per poteto-mode's `playbooks/prototype.md`. Compare on direction first, then size and readability.
- Challenge the plan with `pstack:interrogate` and `pstack:blast-radius` (what the change breaks elsewhere, proven by running real code). Fix the plan before writing code. A change with real state transitions (a multi-step admin flow, a revalidation sequence) may earn a model with `pstack:statechart`; most issues here do not.
- A new domain word goes into `GLOSSARY.md` in the same PR (`mattpocock-skills:domain-modeling`). A hard-to-reverse decision gets an ADR drafted in the decision log, proposed in the report, left uncommitted.

## 2. Implement

- A preparatory refactor slice from step 1 comes first, as its own commit.
- Once step 1 has fixed the interfaces, independent units go to parallel `pstack:poteto-agent` subagents, one per unit. The main thread integrates and runs the checks.
- New rules and data shaping (pure functions in `src/lib/` or beside their component) are built red-green-refactor with `pstack:tdd`, testing behaviour a visitor or the owner would recognise (`pstack:principle-test-behavior-not-implementation`). Pages, components, blocks and the admin are proven in step 4 instead (`CODING_STANDARDS.md`, "Tests"). Every edge case from step 1 ends with a test or a planned verify step.
- A schema change ships whole: collection or block, migration, regenerated types (README, "Changing the Schema").
- Build, verify and commit one small unit before the next (`pstack:principle-sequence-verifiable-units`). Single test files while you work, `pnpm check` at the end of the step. Commits in Conventional Commits.

## 3. Review

Run each pass on the diff against `origin/main`, fix every real finding, log every rejected one. Passes 1 to 4 are independent: fan them out.

1. `simplify`: reuse, simplification, altitude. This is where the diff shrinks.
2. The thermo-nuclear review: read `.claude/skills/thermo-nuclear-code-quality-review/SKILL.md` and follow it on this diff. A contained change from step 1 skips it.
3. `code-review high`: bugs.
4. `mattpocock-skills:code-review` against `origin/main`: `CODING_STANDARDS.md` and the issue as spec.
5. `pstack:no-comments`: comments that state why and only why.
6. Read the diff as the reviewer: every added function readable in one screen, every file on the expected file list or carrying its reason.

poteto-mode's `/deslop` comes from the `cursor-team-kit` plugin, which has no Claude Code build: passes 1, 2 and 6 cover it. Write `Skipped in Claude Code: deslop.` in the decision log.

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

This step replaces poteto-mode's "Opening a PR" playbook.

- Push the branch and open the PR, ready for review, against `main` with `gh pr create`. Title in Conventional Commits. Body from `mattpocock-skills:pr`, plus `Closes #<n>`, the decisions and the alternatives rejected (including the bigger option you did not take), the follow-ups, and the proof link.
- A large preparatory refactor goes in its own PR first; the feature PR is based on its branch.

## 6. Babysit

Follow poteto-mode's Babysit playbook in `drive` mode, with these changes:

- **Done** is every check green (`check` and the Vercel preview), no review thread left unaddressed, and a clean merge into `main`.
- **Waiting**: when the harness watches the PR for you (Claude desktop's Auto-fix), let it wake you. Otherwise use the playbook's watcher.
- **Conflict**: merge `origin/main` into the branch, resolve, rerun `pnpm check`. Still no rebase and no force-push.
- **`check` fails**: read `gh run view <run-id> --log-failed`, reproduce with `pnpm check`, fix at the root cause.
- **Vercel fails**: read the deployment's build log (Vercel tools, or `vercel inspect <url> --logs`). The build runs `payload migrate` against Neon `preview` first; a migration failure there is fixed with a new migration (Hard limits).
- **Preview green**: open the preview URL and load the pages the change touched, read-only.
- **Review threads**: read `.claude/skills/address-pr-reviews/SKILL.md` and follow it, with its autonomous rule.
- A fix that changes behaviour updates the proof: republish the Artifact at the same URL, or post a new proof comment.

## 7. Report

Close the decision log with show-me-your-work's audit against the transcript. Then end with: what was built; the principles that shaped each decision, as poteto-mode asks; the decisions taken alone and the alternatives rejected; the review findings rejected and why; the proposed ADR, if any; the follow-ups; the out-of-scope findings with `file:line`; the proof link; the threads left for the owner. Then stop. The PR waits for the owner's merge.
