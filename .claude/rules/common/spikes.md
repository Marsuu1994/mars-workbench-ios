---
paths:
  - "design/spike/**"
---

# Spikes

Point-in-time proposals for open questions. Two kinds of work start with a spike, not with code, a chat log or a premature refactor:

- a complex task (`.claude/rules/common/workflow.md › Spike first for complex tasks`);
- a design or tooling question with no owner decision yet.

Spikes are not living docs: once decided they are frozen, and once implemented they move to `design/spike/archived/`.

## Lifecycle

1. **Spike** — write a self-contained doc in `design/spike/`, headed `Status: awaiting owner review` and linked from the issue it answers (`.claude/rules/common/issues-and-prs.md › Issues`). An exploration parked until its work is picked up is headed `Status: draft` instead; it moves to awaiting owner review when that work starts.
2. **Review** — go back and forth with the owner on the spike's PR, editing the spike in place each round.
3. **Decided** — once every open question is answered, record the answers in a Decision section and mark `Status: decided`. From here the spike is frozen; later decisions land in the issues and the PRs that make them.
4. **Implement** — build what it decided, and update the living docs (`design/specs/`, `design/design-language/`, `README.md`) so they stand on their own without the spike.
5. **Archive** — in the PR that finishes step 4, `git mv` the spike to `design/spike/archived/` and fix every link to it.

Bad: a decided spike whose last PR landed still sitting in `design/spike/` next to open ones. Good: mars-portfolio's site-scaffold spike, moved to `design/spike/archived/` in the PR that built the skeleton it decided.

## Shape

- **Self-contained**: the trigger (what prompted it), options with honest pros and cons, and a concrete implementation plan per option. Number the open questions so the owner can answer them one by one.
- **The owner's words, when a spike quotes them** (its Decision), follow `.claude/rules/common/reviews.md › Rules`, rule 4: verbatim, with only speech-recognition errors put right.
- **Written in Chinese with English terms**, so that every term matches the code, the mockups and the issues one-to-one:
  - The narrative is Chinese. Product nouns, states and code identifiers stay in English, such as habit / project / step / one-off / backlog, `instanceIndex` and `create_plan`.
  - A one-line language note under the header says so.
  - Bad: "项目步骤的生命周期和临时任务一样" (translated terms), or an all-English spike. Good: "Project step 的生命周期和 one-off（`AD_HOC`）一样".
