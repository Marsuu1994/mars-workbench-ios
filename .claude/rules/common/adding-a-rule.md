---
paths:
  - "**/*.md"
  - "scripts/**"
  - "eslint.config.mjs"
---

# Adding a rule

Every rule has one home, and everything else points to it (`.claude/rules/common/doc-style.md › One home`).

- Every rule goes in a file in `.claude/rules/`. `AGENTS.md` and a folder's README hold facts, commands and maps, and point to the rules.
- A rule that holds in any project goes in `.claude/rules/common/`, and one that holds in this project alone in `.claude/rules/project/`.
- A file whose rules are for one kind of file names that kind in `paths:`. For example, how to write a test goes in `.claude/rules/common/tests.md`. A file whose rules every task needs has no `paths:`.
- A rule a linter or script can check goes into the tool, with at most one line in a rule file.
- Before adding a rule, read the whole doc it goes into for rules it would repeat. Move what they share into one place they all point to, or write only what is new and say which rule the rest follows.

## What a new rule does to old work

A new or changed rule can leave specs, code and tests that break it. The PR that brings the rule to a project says how they catch up:

- **A few places**: the same PR fixes them all.
- **Many places**: the PR lists them in a file that a check reads, and the list only gets shorter.
  - New work follows the new rule and never joins the list.
  - A change that edits something on the list fixes it, and takes it off the list in the same PR.
  - The PR that empties the list deletes the list, and the part of the check that reads it.
  - Good: mars-workbench's `design/specs/legacy.txt`, which `check:spec` reads.

No rule file keeps the old rule beside the new one. Spikes, mockups and review logs stay as they were written, so they never need to catch up.
