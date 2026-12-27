---
paths:
  - "design/mockup/**"
---

# Mockups

A file in `design/mockup/` is a design that isn't built yet: a full, self-contained HTML document with inline styles and no shared stylesheets. It has a doctype and a viewport tag, so it shows at phone width on a phone.

## The four tabs

Every mockup has the same four tabs, floating at the bottom of the screen. Each tab is a whole page, and switching tabs swaps the page. The tabs all fit a phone's width, with no sideways scrolling.

- **设计**: the drawing. How it is laid out, such as one page or a second row of tabs, is each project's own: `.claude/rules/project/design.md › Mockups`.
  - An introduction is a line or two, so the first screen already shows the design.
- **决策**: each round's choices and trade-offs, the newest round first. A round names what the owner picked, what was dropped and why, and what is still open, so the owner can re-orient from the mockup alone.
  - It records what the dropped options were, so they aren't lost when the drawing keeps only the chosen one. The review log in `reviews/` still records each round, as `.claude/rules/common/reviews.md` says.
- **Context**: what helps the owner understand the design: its background, and the research, each point with its source.
- **大纲**: the spec outline, in Chinese with English terms for product and technical words, like the spikes.
  - It lists the spec's Context, then each area's items, one line each.
  - It lists every behaviour the design adds, such as an order or an edge case. For a motion, it says what starts it, how long it lasts, and how many show at once.
  - The owner reviews it together with the drawing. Once the design is decided, `spec-and-build` or `write-spec` turns each line into an item (`.claude/rules/common/workflow.md › UI Workflow`).

**Only the drawing and the 大纲 are the design.** The drawing says how it looks, and the 大纲 says what it does. A behaviour that only the Context tab or the mockup's code has isn't part of the design.

No tab repeats what another tab says. An idea for later goes to an issue, not into the mockup (`.claude/rules/common/issues-and-prs.md › Issues`).

## The rules for every mockup

- Name it `design/mockup/mockup-<area>.html` from the first draft and keep that name through every round, so its link never changes. Link it from its spike, and from its issue (`.claude/rules/common/issues-and-prs.md › Issues`).
- Link it in its PR's description, rendered through raw.githack. The repository is public, so the link needs no sign-in. The link reads `https://raw.githack.com/<owner>/<repo>/<branch>/design/mockup/<file>.html`.
  - The Mockup links check (`npm run check:mockup-links`) fails while a mockup the PR changes isn't linked, and prints the line to paste.
  - A cloud session gives that link in its reply after each push that changes the mockup, so the owner can open the newest round with a tap. The owner reads the reply in the Claude app on a phone.
  - The session doesn't send the mockup's file into the conversation.
- Put the freshness script in its `<head>`: the `<script data-mockup-latest>` block of any current mockup, copied as is. With no mockup in the folder, take it from the last one in the history: `git log --diff-filter=D --name-only -- design/mockup` finds it, and `git show <that commit>^:<the file>` prints it. The Mockup links check fails a changed mockup without the script.
- A branch link on raw.githack can serve a copy minutes old. The freshness script moves the page to the newest commit's link, which never goes stale, so the description's branch link always opens the latest round.
- When the owner has to choose, draw every option side by side, each at desktop and phone width where the design needs both. Rank them by `.claude/rules/common/principles.md`, and say which you recommend.
- Back a choice with research: how others solve it.
- Write the narrative (decisions, Context, labels) in Chinese with English terms, like the spikes; the product's own copy on the drawn pages stays English.
- Once the owner picks, the mockup keeps only the chosen design — the rest stay in its history. A pick is not approval: a design is decided — `final version · decided <date>` at the top — only after the owner approves it in so many words.
- Once a design is fully built, the session that builds it deletes the mockup, so the built UI is the design's only source of truth from then on (`.claude/rules/common/workflow.md › UI Workflow`).
