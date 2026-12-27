# Implementation context

What the `implement-spec` and `spec-and-build` skills and the `implement-spec-reviewer` agent read: the skills to build a page's spec items and their tests, the agent to check them. This file points to where each rule lives (`.claude/rules/common/adding-a-rule.md`) and lists the inputs; what the skill and the agent each do is in their own files.

## The standard

- `.claude/rules/common/tests.md` and `.claude/rules/project/tests.md`, in full: which layer tests an item, how every test is written, and how a test holds a spec ID.
- `.claude/rules/project/code.md`, `.claude/rules/common/code-style.md` and `.claude/rules/common/workflow.md › UI Workflow`: where the code goes, how it is written, and how a decided mockup is built (exactly).
- `.claude/rules/common/design.md`, `.claude/rules/project/design.md` and `.claude/rules/common/principles.md`, in full: colour, what a colour change updates with it, how anything that moves is timed, and how copy reads. When the change touches a theme or `globals.css`, read the theme's doc in `design/design-language/` too: the theme's variables and their values.
- `.claude/rules/common/specs.md › Items and IDs` and `.claude/rules/project/specs.md`: what the markers mean, and when an implementation PR is done.

## The inputs

- **The page's spec**, `design/specs/<page>.md`: its items still marked *(pending)* or *(removing)* are the change's scope; for the `spec-and-build` skill, the IDs it names.
- **The decided mockup**, `design/mockup/mockup-<area>.html`, for what the spec leaves to it (`.claude/rules/common/specs.md › What a spec doesn't say`): the layout, the copy, the spacing, the colours, the icons. With no mockup, the owner's words the change came from take its place.
- **The questions the spec left open**: the design's issue, and the review log of the PR that wrote the spec, `reviews/pr-<NNN>.md`.
- **The change**: `git diff <base>`, where the base is usually `main`.
