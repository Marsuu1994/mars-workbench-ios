---
name: design-handoff
description: Handing a decided design to two cloud child sessions in a row: one writes the spec in a PR, the next builds it in a PR stacked on the spec. The owner accepts both PRs at the end. Use in a cloud session when the owner asks to hand off a decided design whose spec outline has more than 20 lines (定档、handoff、开子 session 做 spec 和实现). Not for drawing the design (ui-design), for 20 lines or fewer (spec-and-build), or for the spec or the build in this session (write-spec, implement-spec).
---

# Design handoff — from a decided design to a spec PR and a build PR

Three cloud sessions take a decided design to two PRs the owner accepts at the end:

- **Main session**: the session that drew the design with the `ui-design` skill. It finishes the design PR, starts the spec session, watches, and reports to the owner.
- **Spec session**: a child session started from `main`. It writes the spec with the `write-spec` skill, opens the spec PR, and starts the build session.
- **Build session**: a child session started from the spec branch. It builds the spec with the `implement-spec` skill and opens the build PR, stacked on the spec PR.

Each session reads the rules below, then its own part. The briefs the sessions hand on are at the end, to fill in rather than write anew.

## Rules for every session

- **No questions to the owner.** The owner isn't watching until the end.
  - Where a skill or a rule sends a question to the owner, the session decides it by that rule's own guidance and the Principles (`.claude/rules/common/principles.md`).
  - The session lists each decision in its PR description under `For Mars to confirm` (`.claude/rules/common/issues-and-prs.md › Version Control › The PR description`), for the owner to keep or turn down when accepting.
  - Two cases still reach the owner, through a message to the main session. They are a reviewer's FAIL the session thinks is wrong, and a part of the mockup that can't be built as drawn. The session carries on with the rest meanwhile.
- **Branches**: the spec session works on `spec/<feature>` and the build session on `implement/<feature>` (`.claude/rules/common/issues-and-prs.md › Version Control › Branch names`). Each `create_session` call passes no `outcome_branch`, so each child creates the branch its brief names.
- **Issues**: a handoff opens no issue unless the owner asks for one. When the design has an issue, both PRs name it, and the build PR closes it (`Closes #n`).
- **Each child session owns its PR**, as any cloud session does (`.claude/rules/common/issues-and-prs.md › Version Control › Remote sessions`), and logs the owner's reviews by `.claude/rules/common/reviews.md`.
- **Only the owner merges the spec and build PRs**, the spec PR first.
- **Reports go to the main session**, by `send_message` to the session ID in the brief: when the PR is open and green, after each review round the session handles, and when its part is done.

## Main session

1. **Finish the design PR.** Log the owner's decision (`.claude/rules/common/reviews.md`). The mockup keeps only the chosen design and says `final version · decided <date>` (`.claude/rules/common/mockups.md`). What the owner left to the session goes into the mockup's decisions tab and the PR description. Push, and get CI green.
2. **Merge the design PR** without asking the owner again (`.claude/rules/common/issues-and-prs.md › Version Control › The owner approves a merge`), so the spec session starts from `main`. Follow `.claude/rules/common/issues-and-prs.md › Version Control › Merge`, steps 1 to 3, and skip step 4: this session goes on.
3. **Start the spec session** with `create_session`: `source_url` the repository, `source_revision` `main`, a title naming the feature, and the spec brief below, filled in, with this session's own ID from `get_session`.
4. **Watch.** Keep one check-in with `send_later`, about an hour out, until the build session reports done. At each one, read each child's `status_bucket` (`get_session`) and how its last turn ended (`list_events`, kinds `result`). Steer a stalled or failed child with `send_message`, or take its part over. Cancel the check-in when the build is done.
5. **Report to the owner** each child's report as it comes: the PR, its CI, the decisions it lists, and what it asks the owner to look at. Check the PR's state before repeating a child's claim about it. The last report names the PRs to accept and their merge order: the spec PR, then the build PR.

## Spec session

1. **Write the spec.** On the brief's branch, run the `write-spec` skill, all four steps.
   - Its questions for the owner are decided (`› No questions`).
   - Its report to the owner becomes the PR description and the report to the main session.
   - Where the skill sends open questions to an issue, the spec PR's description holds the decisions instead.
2. **Open the spec PR** against `main`, ready for review. Its description opens with the decided mockup's raw.githack link on `main`, then lists the items added and marked *(removing)*, by ID, the reviewer's verdict and `For Mars to confirm`.
3. **Start the build session** with `create_session`: `source_url` the repository, `source_revision` `spec/<feature>`, a title naming the feature, and the build brief below, filled in. Without a `create_session` tool, send the filled brief to the main session, which starts it.
4. **Report** to the main session: the spec PR, the build session's ID, and the decisions.
5. **Keep the build in step.** After the build session has started, send it a message after every push to the spec branch, such as a review fix, asking it to merge the spec branch in. When the owner merges the spec PR, tell the build session too.

## Build session

1. **Build the spec.** On the brief's branch, run the `implement-spec` skill, all five steps, including the browser check `.claude/rules/common/workflow.md › UI Workflow` calls for and `npm run test:e2e`.
   - The questions the spec left open are in the spec PR's `For Mars to confirm` and its review log.
   - The build is one PR whatever the number of items. With more than 30, say so at the top of the description, with the split the skill would have proposed, so the owner can ask for it.
2. **Open the build PR** against the spec branch, ready for review, so its diff is the build alone. At the top: that it is stacked on the spec PR (link it) and merges after it. Then what the skill's step 5 puts in a PR description, with `For Mars to confirm`.
3. **Follow the spec branch.** When the spec session says the spec branch moved, merge it in and push. When the spec PR merges, point the build PR at `main` (`gh api -X PATCH repos/<owner>/<repo>/pulls/<n> -f base=main`), merge `main` in, and push.
4. **Report** to the main session: the build PR, its Vercel preview, and what the owner should look at.

## Briefs

The spec brief, which the main session fills in:

```text
You are the spec session of a design handoff, started by the main session <main session ID> for the owner, who isn't watching and accepts both PRs at the end. Read .claude/skills/design-handoff/SKILL.md: its rules, then its Spec session part, are your task, and its build brief is the one you fill in for the build session.

- Feature: <feature>. Your branch: spec/<feature>, from main. The build branch: implement/<feature>.
- The design: <owner/repo#n>, merged. Mockup: design/mockup/<file>.html. Review log: reviews/pr-<NNN>.md.
- The spec: design/specs/<page>.md.
- What the owner decided in words, and what the main session decided for the owner: <list, or "nothing beyond the review log">.
- Issues: <none | #n, which the build PR closes>.
```

The build brief, which the spec session fills in:

```text
You are the build session of a design handoff, started by the spec session <spec session ID> for the owner, who isn't watching and accepts both PRs at the end. Read .claude/skills/design-handoff/SKILL.md: its rules, then its Build session part, are your task. Report to the main session <main session ID>.

- Feature: <feature>. Your branch: implement/<feature>, from spec/<feature>.
- The spec PR: <owner/repo#n>, not merged yet. The spec: design/specs/<page>.md. Its review log: reviews/pr-<NNN>.md, when the owner has reviewed it.
- The decided mockup: design/mockup/<file>.html.
- Issues: <none | #n, which your PR closes>.
```
