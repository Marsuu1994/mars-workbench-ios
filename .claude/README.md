# .claude

A map of this folder for people. Claude Code doesn't load it: a session reads the rules, the skills and the agents themselves.

## Shared or this project's own

- **Shared**: everything here except `rules/project/` and `harness-version`. These files are the same, word for word, in every project, and their original is in `mars-harness`. They change there first. The README of `mars-harness` says how.
- **This project's own**: `rules/project/` holds what is true of this project alone. The project writes it and keeps it.

## What each folder holds

```text
.claude/
├── README.md         # this page
├── rules/
│   ├── common/       # shared rules
│   └── project/      # this project's own rules
├── skills/           # the steps of a workflow, such as designing a screen
├── agents/           # subagents: each reviews or checks one thing and reports back
├── context/          # what a skill and the agent that reviews its work both read
├── hooks/            # scripts Claude Code runs before a tool call: reminders and limits
├── settings.json     # says which hook runs when
└── harness-version   # the mars-harness commit the shared files match
```

## The shared rules

A session loads the first three when it starts. The others load when it works on the files they are for.

- `.claude/rules/common/owner.md`: how a session talks with the owner.
- `.claude/rules/common/issues-and-prs.md`: issues, branches, pushes, merges and PR descriptions.
- `.claude/rules/common/workflow.md`: when to write a spike, how UI goes from design to code, and when each agent runs.
- `.claude/rules/common/adding-a-rule.md`: where a new rule goes.
- `.claude/rules/common/code-style.md`: how code is written.
- `.claude/rules/common/design.md`: how colour, themes, widths and motion work.
- `.claude/rules/common/doc-style.md`: how a doc is written, with an ID for each rule.
- `.claude/rules/common/mockups.md`: how a design is drawn before it is built.
- `.claude/rules/common/principles.md`: what every design is judged by.
- `.claude/rules/common/reviews.md`: how the owner's reviews are logged.
- `.claude/rules/common/specs.md`: how a page's behaviour is written down.
- `.claude/rules/common/spikes.md`: how an open question is researched and decided.
- `.claude/rules/common/tests.md`: how a test is written.

## This project's own rules

- `.claude/rules/project/code.md`: how this project's code is written.
- `.claude/rules/project/design.md`: this project's colours, type, widths and motion.
- `.claude/rules/project/specs.md`: what only this project's specs follow.
- `.claude/rules/project/tests.md`: the test layers this project has, and how each is written.

A project adds a file when it has more to say, such as one for the layers of its server and database.
