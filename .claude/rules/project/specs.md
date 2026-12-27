---
paths:
  - "design/specs/**"
---

# Project specs

How this app's specs are written. They are flows without IDs, as the owner asked, so this file replaces `.claude/rules/common/specs.md` here. If the specs grow IDs later, they follow that file instead.

Without IDs, no test names a spec item and there is no `check:spec`. So a change to a spec goes through none of the skills and reviewers that work by ID: `write-spec`, `implement-spec`, `spec-and-build`, `design-handoff`, `write-spec-reviewer` and `implement-spec-reviewer`. The session updates the spec in the PR that changes the behaviour.

## Shape

One spec per screen. It starts with one paragraph saying what the screen is for, then has these sections:

- **Copy**: every user-facing string the screen shows, so a wording change is a spec change.
- **Flows**: one `##` section per flow, each with:
  - **Trigger**: what the user does, or what happens, that starts it;
  - **Steps**: numbered, in the order they happen, each a whole sentence saying who does what;
  - **Rules**: what always holds, and the edge cases.
- **Not in this version**: what someone might expect and the app doesn't do, so its absence reads as a decision.

## Writing it

- **A spec says what the app does now.** Why it was built that way lives in the spike it came from, and how lives in the code.
- **What the user sees and what the phone keeps**, not which type does it. A type or file name appears only where it is the clearest way to point at something, such as the outbox's folders.
- **A rule that comes from the server names it**: the entry's length is mars-workbench's `DUMP_ENTRY_MAX_LENGTH`, and the batch limit its `DUMP_BATCH_LIMIT`.

## Content files

The app has none. Its few words are in the views, and each screen's spec lists them under Copy.

## This project's displayed objects

None: the app shows no drawing, video or animation of its own.
