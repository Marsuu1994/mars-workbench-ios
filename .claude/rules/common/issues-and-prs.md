# Issues and pull requests

## Issues

Open work lives in GitHub issues, never in a file. An agent proposes an issue and waits, and opens it only once the owner approves. Read an issue with `gh issue view <n>` on the owner's machine, or the GitHub tools in a cloud session.

- **An idea keeps one issue** from its first design to its last build. The session that makes a spike or a mockup links to it from the issue.
- **Every PR names its issue**: `Closes #n` when the PR finishes the issue, `Refs #n` when work on it is left.
- **After a `Refs #n` PR merges**, the session checks the issue. When everything it asks for is done, the session closes it; otherwise it comments what is left.
- **Open questions** a PR leaves go on the issue, where the next PR's session reads them. A design handoff's PRs (`.claude/rules/common/workflow.md › UI Workflow`) carry them in their descriptions instead.

Each issue carries one label:

- `idea`: an idea for later, not scheduled yet. When work on the idea starts, the session moves its issue to `design`.
- `design`: an idea being worked on, from its design to its last build. The owner decides the design fully.
- `enhancement`: a small improvement that needs no design.
- `bug`: something built that is wrong.
- `harness`: a change to how the work is done: the rules, skills, agents, CI checks.

## Version Control

- **Local sessions** (on the owner's machine): the session makes and stages the changes, summarizes them, and waits for approval. It commits, pushes or takes another outward-facing VCS action only with the owner's explicit permission.
- **Remote sessions** (cloud containers):
  - Push: the session commits and pushes with `git push -u origin <branch>` without asking. The one exception is a change that applies one option of a decision the owner hasn't answered yet (`.claude/rules/common/owner.md`).
  - Open PR: once a PR is open, the session subscribes to its activity and sees it through: red CI and review comments are the session's to fix.
- **Merge**: when the owner approves the merge in a remote session, the session:
  1. merges its open PR with a merge commit. If GitHub refuses, the session says why and stops;
  2. stops watching the PR;
  3. checks the PR's issue when the PR names it with `Refs #n` (`› Issues`), then reports the merge in one line;
  4. archives itself. GitHub deletes the merged branch.
- **The owner approves a merge** with **合并**, "merge" or words that mean the same, and the session asks when it isn't sure. The owner asking for a design handoff approves the merge of the design PR too.
- **`main` changes only through a pull request**: a session never commits or pushes to it.
- **Branch names say what the PR does**: `<kind>/<what-it-does>`, kebab-case, a few words. A cloud session names its own branch, without asking the owner, instead of the one its system prompt fixes. The kinds:
  - `design/`: a design (`ui-design`).
  - `spike/`: a spike.
  - `build/`: spec items with their code and tests (`spec-and-build`).
  - `spec/`: a spec PR with no code (`write-spec`).
  - `implement/`: the implementation PR that follows a spec PR (`implement-spec`).
  - `harness/`: the rules, skills, agents, hooks or CI checks.
  - `fix/`: a small change that touches no spec item, such as copy or a style.
- **Harness problems are noted, not fixed on the spot.** The harness is the rules, skills, agents, check scripts and CI. A session that finds a problem in it comments on the `Harness notes` issue and goes on with its task, without asking the owner.
  - The harness changes only in an update, or when the owner asks for a change between updates. In an update, a session reads the notes and the owner picks what changes. When an update runs, and its steps, are in the README of `mars-harness`.
  - What a doc says about the code, such as a README's list of test helpers, is updated with the code, not noted.
  - A note says where the problem is, what happened, the change it suggests, and the PR where the session met it.
  - The session reads the earlier notes first. When one already names the problem, the new note says so, and the session tells the owner in its last report.
  - When a rule blocks the task or would make the work wrong, the session doesn't change the rule. It does the work without that rule this once, says so in the PR description, and notes the problem. A rule about the owner's permission, such as for a merge, always holds.
  - When a broken check blocks the PR, the session asks the owner whether to fix the check now.
  - A harness change the owner asks for between updates is the smallest one that works, and the PR description says what it is and why.
- **Before every push**:
  1. The issues: the PR names its issue (`› Issues`). When the change alters an issue's plan, the session says so on that issue.
  2. `README.md › Current State`: update it as the comment under its heading says.
  3. If the change alters a rule or what a folder holds, update the doc that says so: its rule file, AGENTS.md or that folder's README.
  4. Run `npm run format`, then `npm run check` and `npm test`, and `npm run test:e2e` when a page changed.
- **The PR description** lets the owner decide without opening the diff:
  - The description says what the PR is now, not what its first commit was. When a push changes what the PR does, the session updates the description.
  - The description quotes every line the owner is asked to confirm, and every line whose meaning a rule change alters, with its file and section. It quotes each line under `Now:` and `After:`.
  - Everything the owner must decide sits under one `For Mars to confirm` heading (`.claude/rules/common/owner.md`). Each decision under it gives its options and the one the session recommends.
  - Once the owner answers, the session adds `Done in <commit>: <what changed>` under the decision. It never deletes the decision.

## What the owner reads in a PR

The owner reads closely only what changes the meaning. The session sorts each change in a PR into one of three kinds:

- **Meaning**: new content is written, or content is deleted, or a rule, a behaviour or a fact now says something else.
- **Wording**: the text says the same thing more clearly, such as an "it" replaced by the noun it stands for.
- **Mechanical**: a move, a rename, a fixed pointer, formatting, a generated file, or a word-for-word copy.

A change that adds, drops or alters a condition, an exception or who acts is Meaning, however few words it touches. So is a change the session isn't sure about.

How the PR shows the three kinds:

- **Commits**: each commit holds one kind and names it at the start of its title, such as `Wording: …`. The description links the Meaning commits, so the owner can open them alone.
- **Description**: Meaning comes first, in full. Wording and Mechanical go in one closed `<details>` block, whose `<summary>` says in a sentence what they do and in how many files.
  - Inside the block, each file or group of files gets one line that says what was done there, with no quotes.
  - The `Doc growth:` and `Doc review:` lines go at the end of the block, or at the end of the description when it has no block.
- **A PR of its own**: when most of a PR's diff is Mechanical, those changes go in a separate PR, which the owner approves without reading it line by line.
