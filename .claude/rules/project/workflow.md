# Project workflow

What every session in this app follows, beside `.claude/rules/common/workflow.md` and `.claude/rules/common/issues-and-prs.md`.

## What a session can build

- **A cloud session runs on Linux, with no Xcode.** It can build and test `DumpCore` and change `project.yml`, but it can't build the app.
- **CI's macOS job and the owner's Mac build the app target.** When a change touches `DumpApp/` and CI's macOS job is its only build, the PR says so.
- **On a Mac**, a session also runs `xcodegen generate` and builds the app before every push (`AGENTS.md › Commands`).

## Spikes

- **A new screen, or a change to what is stored on the phone or sent to the server**, is a complex task too, so it starts with a spike (`.claude/rules/common/workflow.md › Spike first for complex tasks`).
- **A change that needs the server too** starts with the server's side in mars-workbench, which owns the API. Its spike is written there, and the iOS part is copied here.
- For each open question in a spike, the session marks the answer it recommends.
- **Apple's API names stay in English** in a spike, as code identifiers do.
- **Facts that move are dated**: a price, an Apple or GitHub limit, or a version is written as of the spike's date, with where to check it.
