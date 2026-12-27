---
name: spec-and-build
description: Writing a page's spec items, their code and their tests in one PR, reviewed by the write-spec-reviewer and implement-spec-reviewer agents. Use for a decided mockup whose spec outline has 20 lines or fewer, and for every change to a spec's items that no mockup drives: the owner decides it in words (直接做、改一下行为、不用设计), or an issue, a rule or a harness change makes items wrong. Not for UI that has to be drawn first (ui-design), not for an outline of more than 20 lines (design-handoff), and not for a change that touches no item, such as copy, a colour or a refactor.
---

# Spec and build — from a small decided mockup or the owner's words to items, code and tests in one PR

The `write-spec` and `implement-spec` skills take a decided mockup whose spec outline has more than 20 lines to a spec PR, then a build PR. This skill takes every other change to a spec's items to one PR (`.claude/rules/common/workflow.md › UI Workflow`), so the spec and the code land together and no item carries a marker.

The source of the change:

- **The decided mockup**, when there is one (`.claude/context/write-spec-context.md › The inputs`).
- **The owner's words**, with no mockup: their messages in this session, and the review log of the PR when they wrote on one (`reviews/pr-<NNN>.md`).

The session asks the owner what the source leaves open, before it writes the item.

## 1. Read

`.claude/context/write-spec-context.md` and `.claude/context/implement-spec-context.md`, and everything they point to. Each says how the owner's words stand in for a mockup when there is none.

## 2. Sort the change

Before writing anything, start from the decided mockup's spec outline, line by line, or from the owner's words. List, page by page:

- **Added**: the behaviour no item holds yet. Each gets a new ID (`.claude/rules/common/specs.md › Items and IDs`).
- **Edited and deleted**: the built items the source changes or takes away. Spec and code land together, so they are edited in place, with no marker (`.claude/rules/common/specs.md › Items and IDs`, a change to an item that's already built).
- **Touched**: the built items the source doesn't name, but the change makes wrong or narrower (`.claude/rules/common/specs.md › Items and IDs`).
  - Nothing asked for them, so only a search finds them, and their tests are the ones left behind. So they are listed apart.
  - Search the page's spec, and the spec of every page the changed components show on, for the behaviour the change reaches: a motion, a state, a part that goes.
- **Not an item**: a number a reader can't notice, such as a frame rate, goes to the design language or the code (`.claude/rules/common/specs.md › What a spec doesn't say`).

With more than 30 items, ask the owner whether to split the change first (`implement-spec › 2. Plan`).

## 3. Write the spec, and review it

1. Write the items by `write-spec › 2. Write`, points 3 to 5, the edited and touched ones included. Drop quoted content (`.claude/rules/common/specs.md › Content`).
2. Spawn the `write-spec-reviewer` agent with its brief (`.claude/agents/write-spec-reviewer.md › The brief`). Act on its report as `write-spec › 3. Review` says.

The spec is reviewed before the code, so the tests are written from the words that stand.

## 4. Build

1. The added and edited items: `implement-spec › 3. Build`, a test first for each, seen to fail, then the code.
2. The touched items: read each one's test against its new words, and rewrite what no longer proves them. Then break the line the item depends on once, to see the test turn red (`.claude/rules/common/tests.md › Every test`). Each break goes on the list `implement-spec › 4. Review` keeps.
3. The deleted items: their tests, and the code only they needed, go with them.
4. If a folder's components changed, update its README so everything it says is true now (`.claude/rules/common/doc-style.md › EDIT-1`).
5. With a decided mockup, delete it as `.claude/rules/common/mockups.md` says.

## 5. Review and report

Follow `implement-spec › 4. Review` and `implement-spec › 5. Report`. The `implement-spec-reviewer` agent's brief is in its file (`.claude/agents/implement-spec-reviewer.md › The brief`): the IDs go in its four groups, added, edited, deleted and touched.

The PR names the owner's issue when there is one, and opens none (`.claude/rules/common/issues-and-prs.md › Issues`). Its description lists the items by the same four groups, and both reviewers' verdicts, round by round.
