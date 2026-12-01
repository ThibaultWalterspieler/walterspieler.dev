---
name: address-pr-reviews
description: Work through every unaddressed review comment on a PR (`/address-pr-reviews 52`; with no argument, the current branch's PR). Judges each against the issue and the code, fixes the real ones, replies, resolves, and brings back what needs your decision.
argument-hint: "[PR number]"
disable-model-invocation: true
---

# Address PR reviews

A review comment is a claim about the code. Decide whether the claim holds, act on it if it does, and leave a trace anyone can follow: every thread you resolve carries your reply.

## 1. Collect

The PR is `$ARGUMENTS`, or the current branch's (`gh pr view --json number`). Gather:

- **Review threads**, with their node id, state, path, line and comments:

  ```bash
  gh api graphql -F owner='{owner}' -F repo='{repo}' -F n=<pr> -f query='
    query($owner:String!,$repo:String!,$n:Int!){repository(owner:$owner,name:$repo){pullRequest(number:$n){
      reviewThreads(first:100){nodes{id isResolved path line
        comments(first:50){nodes{databaseId author{login} body}}}}}}}'
  ```

  A thread is **unaddressed** when it is unresolved and nobody replied after its opening comment, whoever opened it and whatever commit it was raised on.

- **Review bodies and PR comments** (`gh pr view <pr> --json reviews,comments`). A finding that lives only there is an item like any other.

Note each author. The owner's comment is an instruction; a bot's, including a `code-review --comment` run, is a hypothesis.

## 2. Judge, one item at a time

Read the code at the cited line and the reason it is that way: the issue the PR closes, the PR body, the ADRs, `CODING_STANDARDS.md`, the decision log in `.claude/autonomous/` if one exists. Then put the item in exactly one box:

| Box               | Meaning                                                                                                   | What you do                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Real bug          | wrong behaviour, a broken page, a leak of drafts, a security gap, a regression                            | fix it; add the test that would have caught it when it is a pure rule, rerun the verify step when it is a page |
| Valid, small      | naming, a clearer message, a guard with a reachable path                                                  | fix it when that costs less than the reply; otherwise say why not                                              |
| Wrong or overkill | misreads the code, asks for what the issue excludes, generic advice that does not apply here              | keep the code; say in one or two sentences what the comment missed, pointing at the line or the rule           |
| Needs a decision  | a product or scope question, two defensible designs, two comments that contradict each other or the issue | bring it to the owner with the thread, your reading and a recommendation; leave it open and unanswered         |

**The burden of proof is on the comment.** The code on the branch was written with the issue and the repo's rules in hand; a bot comment saw a diff hunk. The question is whether the claim holds against what the code has to do, and the answer comes from the issue, an ADR, a standard or the code it follows. A comment you cannot corroborate changes nothing. Before a fix that changes what a visitor sees or what the CMS stores, name the rule you are applying and where it comes from; when you cannot, the item needs a decision.

An owner's comment is done as asked, unless it contradicts the issue, an ADR or another of their comments: then it needs a decision.

## 3. Fix, reply, resolve

1. Fixes follow the usual bar: `pnpm check` green, the verify step rerun for anything visible. Commit as `fix(review): …` and push.
2. Reply once per thread, two to four sentences for a reader who has not seen this session: what you did or did not do, and why, with the commit when you fixed something.

   ```bash
   gh api repos/{owner}/{repo}/pulls/<pr>/comments/<first-comment-databaseId>/replies -f body='…'
   ```

3. Resolve after the reply is posted and the fix is pushed:

   ```bash
   gh api graphql -F id=<thread-node-id> -f query='mutation($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}'
   ```

Items from review bodies and PR comments get one PR comment (`gh pr comment`) quoting each finding in a line with what was done.

**Run from `/autonomous`**: a "Needs a decision" item stops nothing. Leave it open and unanswered, and carry it to the report.

## 4. Report

One line per item: `path:line` (or "review body"), box, what was done. Then the checks and verify steps run for the fixes, and the items left open with the question for the owner.
