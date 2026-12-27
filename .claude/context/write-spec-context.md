# Write spec context

What the `write-spec` and `spec-and-build` skills read to write a spec change, and what the `write-spec-reviewer` agent reads to check it.

This file points to where each rule lives (`.claude/rules/common/adding-a-rule.md`) and says how to read the inputs. What the skills and the agent each do is in their own files.

## The standard

- `.claude/rules/common/specs.md`, in full. A spec change from a design is written and checked against `.claude/rules/common/specs.md › Spec v2`, `.claude/rules/common/specs.md › Items and IDs`, `.claude/rules/common/specs.md › Content`, `.claude/rules/common/specs.md › Writing items from a design` and `.claude/rules/common/specs.md › What a spec doesn't say`.
- `.claude/rules/project/specs.md`, in full: what only this project's specs follow.
- `.claude/rules/common/doc-style.md`, for how the items read.

## The inputs

- **The page's spec**, `design/specs/<page>.md`, and `npm run check:spec -- --list <page>`, which prints each item with where it stands and the tests holding it.
- **The decided mockup**, `design/mockup/mockup-<area>.html`: its four tabs. Only the drawing and the outline (大纲) count, not the Context tab or the code (`.claude/rules/common/mockups.md › The four tabs`).
  - The skills strip the HTML tags with a short script instead of reading the whole file.
  - The reviewer's shell runs no script, so the reviewer finds the drawing and the outline with Grep and reads them with Read.
- **Or, with no mockup, the owner's words** (the `spec-and-build` skill): the messages in which the owner decided the change, quoted. They take the decided mockup's place in `.claude/rules/common/specs.md › Writing items from a design`: the items come from them, and what they leave open is a question.
- **The design PR's review log**, `reviews/pr-<NNN>.md`, and the design's issue: what the owner decided in words that the drawing doesn't show.
- **The owner's answers in the session** that the review log doesn't hold yet, and **the questions still open for the owner**.
- **The change**: `git diff <base> -- design/specs/<page>.md`, where the base is usually `main`.
