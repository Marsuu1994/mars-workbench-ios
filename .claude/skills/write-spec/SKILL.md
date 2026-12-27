---
name: write-spec
description: Writing a page's spec v2 items from a decided mockup — the new behaviour marked *(pending)*, what it replaces marked *(removing)*, what the mockup leaves open listed for the owner — then reviewed by the write-spec-reviewer agent. Use in a design handoff's spec session, for a decided mockup whose spec outline has more than 20 lines. Use it too when the owner asks for the spec alone (写 spec). Not for designing (ui-design), not for building the items (implement-spec), and not for an outline of 20 lines or fewer or a change decided in words, whose spec and code land together (spec-and-build).
---

# Write spec — from a decided mockup to pending items

The spec is what the implementation is built and tested against, and the session that builds it works from the spec alone. The owner decides the design; this skill writes down what the design decided, and asks about the rest.

## 1. Read

`.claude/context/write-spec-context.md`, and everything it points to: the standard and the inputs. Stop before writing anything, and tell the owner, when nothing in the mockup is marked decided.

When the decided mockup leaves out a case the items need — a state it doesn't draw, such as an empty list, the last one of something or an error — the design isn't finished there. Tell the owner, and offer to draw it first with the `ui-design` skill, rather than writing the item from a guess or asking the owner to pick between behaviours in words.

## 2. Write

1. **Start from the decided mockup's spec outline** (`.claude/rules/common/mockups.md`). Each line becomes a new item, a change to an existing one, or a question for the owner. If the drawing shows something the outline leaves out, ask the owner about it.
2. **Find the built items the design makes wrong or narrower**, the way `spec-and-build › 2. Sort the change` finds its touched items. Change each one, as `.claude/rules/common/specs.md › Items and IDs` says when the spec is merged first.
3. **Write the items** by `.claude/rules/common/specs.md`: the markers and IDs by `.claude/rules/common/specs.md › Items and IDs`, the items themselves by `.claude/rules/common/specs.md › Writing items from a design` and `.claude/rules/common/specs.md › Content`.
4. **Run `npm run check:spec`**, and fix the spec until it passes.
5. **Read the spec once as its reader would**, someone with no coding background, against `.claude/rules/common/specs.md` and `.claude/rules/common/doc-style.md`. Fix every sentence that breaks those docs, or that reader wouldn't understand, before the reviewer sees it.

## 3. Review

1. Spawn the `write-spec-reviewer` agent with its brief (`.claude/agents/write-spec-reviewer.md › The brief`).
2. Fix every FAIL, then run the reviewer again. Any other change to the spec, however small, needs a new run too: the owner's new answer, a reordering. Run the reviewer until its verdict is PASS, three rounds at most (`implement-spec › 4. Review`, step 5).
3. A FAIL you think is wrong goes to the owner with both readings. Don't argue it away.

## 4. Report and hand off

1. Report to the owner: the items added and marked *(removing)*, by ID, one line each; the reviewer's verdict; and the questions, each with your recommendation.
2. The spec lands with no code, on a spec PR of its own (`.claude/rules/common/workflow.md › UI Workflow`). Which issue it names, and where the questions still open go: `.claude/rules/common/issues-and-prs.md › Issues`.
3. The implementation starts from `main` with the `implement-spec` skill, from the spec and the mockup, not from this session's context.

In a design handoff, `design-handoff › Spec session` says where the questions and the implementation go instead.
