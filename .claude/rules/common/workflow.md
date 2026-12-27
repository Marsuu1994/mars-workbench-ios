# Workflow

## Spike first for complex tasks

A complex task starts with a spike in `design/spike/`, not code. A task is complex when it has:

- several PRs;
- a new kind of page or content;
- a data-model change, or a new set of tools for agents, such as MCP tools;
- a new dependency;
- a choice with real tradeoffs.

When the owner hasn't asked for a spike, the session asks the owner whether to write one before it starts. Lifecycle and shape: `.claude/rules/common/spikes.md`.

## Subagents

The session delegates to a subagent only work whose tool output would outgrow the brief and the report. The exception is a reviewer: it reads the change without being anchored on the session's own work.

How an agent's file is written: `.claude/rules/common/doc-style.md › JOB-6`, `.claude/rules/common/doc-style.md › JOB-10` and `.claude/rules/common/doc-style.md › JOB-11`.

- `ui-verifier`: the browser check (`› UI Workflow`).
- `write-spec-reviewer`: every change that adds, edits, marks or deletes a spec's items, whether a skill made it (`write-spec`, `spec-and-build`) or not, a harness change included. A build that only drops *(pending)* markers or deletes *(removing)* items doesn't need it.
- `implement-spec-reviewer`: every change that builds, edits or deletes a spec's items in the code, or the tests that hold them. It runs before the push, whether a skill made the change (`implement-spec`, `spec-and-build`) or not.
- `doc-reviewer`: every change to a rule doc, before the push. Which docs are rule docs: `.claude/agents/doc-reviewer.md › The rule docs`. The session fixes every finding before the next round. Once `doc-reviewer` passes, the session writes `Doc review: PASS at <commit>` in the PR description.

## UI Workflow

- **Built UI has one source of truth**, which `AGENTS.md › Where built UI shows` names. The session that builds UI keeps it true to the product.
- **Verification is CI's and the owner's.** CI runs the tests a change needs on every push (`.claude/rules/project/tests.md`). The owner accepts UI on the Vercel preview.
- **A browser check is the exception.** The session delegates it to the `ui-verifier` subagent with a brief. The session reads its verdict, and opens a screenshot only when it says UNSURE. A change gets one browser check when it has:
  - a layout change: wrapping, overflow, breakpoints;
  - a new figure;
  - a change to a motion, a transition, the browser's Back button or scrolling;
  - any other change `AGENTS.md › Where built UI shows` says needs one;
  - the owner's request for one.
- **New UI goes design, spec, implementation.**
  - Design: the session draws a design that isn't built yet as a self-contained HTML mockup in `design/mockup/`, and the owner reviews it until it is decided. The `ui-design` skill holds the steps, and `.claude/rules/common/mockups.md` says how a mockup is drawn, linked and deleted.
  - Spec and build, when the decided mockup's spec outline (`.claude/rules/common/mockups.md`) has 20 lines or fewer: the `spec-and-build` skill writes the items, the code and the tests in one PR.
  - Spec and build, with more than 20 lines: once the owner asks for a design handoff, the `design-handoff` skill hands them to two cloud child sessions in a row. One opens the spec PR (`write-spec`), the other the implementation PR (`implement-spec`), and the owner accepts both at the end.
- **A change decided in words goes in one PR**, through the `spec-and-build` skill: spec items, code and tests together, checked by both spec reviewers. The skill covers:
  - a change the owner decides in words: what a built page does, a small behaviour that needs no design, or a part of a page taken away;
  - any other task that changes a spec's items with no decided mockup behind it, such as a rule change that rewrites or removes items and their tests.
- **Build it exactly.** Implement the approved mockup exactly (layout, spacing, text, colours, figures, states). If something can't be built as-is, the session first raises it with the owner and updates the mockup.
