---
name: ui-design
description: Designing UI in this repository — a mockup of a new screen, state, layout or interaction, researched, drawn as options side by side, reviewed by the owner round by round until decided. Use whenever the owner asks for a mockup, a design, 设计, 画个 mockup, a new screen or a changed layout or interaction that isn't built yet — before any component code. Not for copy, colour or spacing tweaks the owner described exactly, and not for building a design that is already decided.
---

# UI design — from idea to a decided mockup

This skill covers the design: one design PR, from the first draft to the round the owner calls decided. The rules each step follows live in the docs it points to; read them at the step, not up front.

## 1. Rules

Read `.claude/rules/common/workflow.md › UI Workflow`, then `.claude/rules/common/mockups.md` (how a mockup is drawn, hosted and reviewed), then `.claude/rules/common/principles.md`. The Principles are what the owner judges a design by: check every option against them before showing it.

## 2. What exists

- The current spec (`design/specs/<page>.md`): where it covers the area, design within it; where it doesn't yet — the spec may come after the mockup — the owner's prompt is the requirement. Either way, list what the spec will need to say as a question on the PR, for the spec to write.
- The page as it is today (`AGENTS.md › Where built UI shows`), at both widths and in every theme.
- The components the change touches: their structure and tokens. Draw Before from them exactly, and grow After out of the same parts — the same sections, cards and drawings — rather than new ones.

## 3. Research

Before drawing, find how other products solve the same problem. What the research needs is in `.claude/rules/common/mockups.md`.

- A subagent can do the reading, so the pages stay out of this session. Ask it for patterns rather than products, each with its source and its fit for this design, not the page contents.
- Start with Apple: its HIG and its own apps are the owner's reference for how a thing should feel.

## 4. Options

Draw `design/mockup/mockup-<area>.html` as `.claude/rules/common/mockups.md` says:

- Options side by side, ranked by the Principles, with your recommendation.
- Real data, not one tidy case. Show the combinations the owner will actually meet.
- For an interaction, make After clickable, so the owner can try it.
- A design with several parts: laid out as `.claude/rules/project/design.md › Mockups` says.
- Its other three tabs (`.claude/rules/common/mockups.md › The four tabs`), kept in step with the drawing every round.

Before pushing, check it renders: every screen, every theme, no console errors. After pushing, give the owner the mockup's link in your reply (`.claude/rules/common/mockups.md`).

Update the design's issue to say what the design does, and link the mockup from it (`.claude/rules/common/issues-and-prs.md › Issues`). When the owner asks for the PR, put the mockup's link at the top of its description (`.claude/rules/common/mockups.md`) and the owner's open questions under it.

## 5. Review rounds

The owner answers on the PR or in a local session, and often decides on seeing: "draw it and let me look", "take it out and let me see". So answer a doubt with a drawing, not an argument.

- Each round: change the mockup, push, give the owner its link, answer each point, and log the round in `reviews/pr-<NNN>.md` (`.claude/rules/common/reviews.md`; local-session rounds too).
- A pick is not approval: only the owner's explicit approval makes a design or a module decided (`.claude/rules/common/mockups.md`). Then the design's issue says decided.

## 6. Handoff

The decided mockup and the review log are the handoff: together they say what was decided, what was turned down and why. Whoever writes the spec and builds the design starts from them, not from this session's context.

## After the design is decided

What comes next depends on the decided mockup's spec outline: `.claude/rules/common/workflow.md › UI Workflow` names the skill for each length.
