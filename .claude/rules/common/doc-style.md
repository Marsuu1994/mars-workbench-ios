---
paths:
  - "*.md"
  - "**/*.md"
---

# Doc style

The rules every doc in this repository follows. Docs are written for the owner to read; agents read them too.

- A session that writes a doc follows these rules. `doc-reviewer`, or `write-spec-reviewer` for a spec, judges the change by their IDs (`.claude/rules/common/workflow.md › Subagents`).
- Each rule says who checks it. (script): `check:docs` or `check:doc-growth` checks it, and a test of that script names the rule's ID at the start of its title (`it('PLAIN-1: passes a sentence of the longest length, …')`). (llm): the reviewer judges it.
- IDs take the form `AREA-n`, and a new ID is one more than the highest in its area (`.claude/rules/common/specs.md › Items and IDs`). A Bad or Good example under a rule has no ID of its own.

## Each kind of doc

Each kind of doc has one job, and its own rules live where the last column says. Every row is (llm).

| ID | Kind | Its job | Its rules |
| --- | --- | --- | --- |
| JOB-1 | AGENTS.md | The facts and commands of the project, and where the rules live | Here |
| JOB-2 | A folder's README | A map of the folder, or the facts its files share | Here |
| JOB-3 | A spec | How one module of the project behaves: a page, a section, or a part several sections share | `.claude/rules/common/specs.md` |
| JOB-4 | A spike | One open question: the options, and what the owner decided | `.claude/rules/common/spikes.md` |
| JOB-5 | A skill | The steps of one workflow that sessions repeat | Here |
| JOB-6 | An agent | Its brief, under the heading The brief; what it reads; and its report | Here |
| JOB-7 | A context file | What a skill and its reviewer both read: where each rule lives, and the inputs | Here |
| JOB-8 | A file in `.claude/rules/` | Rules for every session, or for one kind of file | Here |

If a doc holds something that belongs to another kind of doc, move it there and leave a pointer.

- **JOB-9** (llm) A folder without a README gets one only when the owner agrees. The session proposes what it would hold, and why.
- **JOB-10** (llm) A skill's or an agent's description says what it does and when to use it.
- **JOB-11** (llm) A reviewer agent holds no rule of its own: it judges a change item by item, by the IDs of the rule doc it reviews against.

## One home

- **HOME-1** (llm) Every rule has one home. Every other doc points to it and never restates it. The table above and `AGENTS.md › Where the rules live` name the homes.
- **HOME-2** (script) A pointer, whole in backticks, finds what it names: a doc, then a heading, bold label or ID after each `›`.
  - The doc is a path from the root, or a skill's or agent's name: `AGENTS.md › Session start`. A link into the repository becomes its path.
  - In its own doc, a pointer can start at `›`: `› One home`. An ID in its own doc is written bare, such as "(DEMO-4)".
- **HOME-3** (llm) A pointer to a rule with an ID names the file and the ID, for example `.claude/rules/common/doc-style.md › EDIT-1`.
- **HOME-4** (llm) A pointer sits in parentheses, unless it is part of the sentence.

## What is true now

- **NOW-1** (llm) `README.md › Current State` and everything under `design/` say what the project is now.
- **NOW-2** (llm) What's still open lives in the issues.
- **NOW-3** (llm) No work record, no quoted messages, no dates. A list of the files, components or keys a change touched is a work record: it lives in the code and the diff.
- **NOW-4** (llm) Where a rule came from lives in its spike and the PR's review log. The full story lives in the PR and the git history.

## Rewrite, don't append

- **EDIT-1** (llm) A change rewrites every sentence it makes wrong, in the same change, and deletes what no longer applies.
- **EDIT-2** (llm) A new rule rewrites the rule it overlaps instead of adding a second.
- **EDIT-3** (llm) Each added sentence says something new, and couldn't join a sentence already there. Length doesn't grow with the diff.
- **EDIT-4** (llm) A rewrite changes as few words as it can and keeps the old sentence's structure, so its meaning doesn't drift. Every fact and rule the old text held stays, as sharp as it was. A block may still change shape to meet SHAPE.
  - Bad: "ask the owner, who approves the growth" rewritten as "the owner decides, and approves the growth", which drops who asks (BUDGET-2 in its first draft).
  - Good: "the session asks the owner, who approves the growth".
- **EDIT-5** (llm) When a PR adds words to a rule doc (`.claude/agents/doc-reviewer.md › The rule docs`), its description says why in a `Doc growth:` line.
- **EDIT-6** (llm) When a change points to a section that breaks these rules, the session reports it to the owner. The owner decides whether to rewrite it now, in later PRs, or not at all.
  - The report gives the file and section, and the rules it breaks.
  - The report quotes the sentences that would change, as they read now, and what they would become.
  - The session reports a harness section in a note (`.claude/rules/common/issues-and-prs.md › Version Control › Harness problems are noted, not fixed on the spot`).

## Budget

- **BUDGET-1** (script) Each kind of doc, and each skill's or agent's description, has a budget in `scripts/docBudgets.json`. A doc already over its budget is frozen at its size.
- **BUDGET-2** (script) A change is never squeezed to fit. If it can't be cut without losing a fact, the session asks the owner. Once the owner approves in words, the session writes `Doc growth: approved by the owner` on a line of its own in the PR description.

## Shape

- **SHAPE-1** (llm) One heading per topic.
- **SHAPE-2** (script) One `#` title, and no heading level skipped.
- **SHAPE-3** (llm) One bullet per point. A bullet that is a full sentence has no label. A bullet that names a thing, such as a file, a term or a helper, reads `name: description`.
  - Bad: one bullet listing seven test helpers with what each does (`test/README.md` before mars-portfolio#137).
  - Good: a bullet per helper, nested under `component/`.
- **SHAPE-4** (script) Two list levels at most: a bullet and its sub-bullets, nothing deeper.
- **SHAPE-5** (script) No more than two paragraphs in a row.
- **SHAPE-6** (script) A paragraph or a bullet is at most 300 characters wide, a CJK character counting 2.

## Plain words

- **PLAIN-1** (script) A sentence is at most 30 words, a CJK character counting half.
- **PLAIN-2** (llm) One idea per sentence. A sentence too long for PLAIN-1 is split, never squeezed until its meaning changes.
- **PLAIN-3** (llm) A sentence that holds a list of conditions is split up.
- **PLAIN-4** (llm) A sentence says who does what, and when.
- **PLAIN-5** (llm) Use subject, verb, object, and common words. Write a verb as a verb: "read it", not "give the reading".
- **PLAIN-6** (llm) Every "it", "its" or "this" points to a noun in the same sentence or the one before.
- **PLAIN-7** (llm) A term gets its meaning the first time it appears.
- **PLAIN-8** (llm) When a rule gives a reason, the reason follows "so": "Every machine runs the npm that `package.json` pins, so the lockfile reads the same everywhere."
- **PLAIN-9** (llm) Say the usual case, then the exception. Don't say an exception never happens.
- **PLAIN-10** (llm) Show the exact text or a real example instead of describing it.
- **PLAIN-11** (llm) Code comments follow PLAIN-1 to PLAIN-10 too.

## Examples and exemptions

- **EX-1** (llm) A rule gives at most one bad and one good example, both from a project that shares these rules.
- **EX-2** (script) A block `check:docs` can't hold is exempted on the line before it, with the rule and a reason: `<!-- doc-style: allow <rule> — <reason> -->`.
