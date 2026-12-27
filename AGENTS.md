# Mars Workbench iOS Agent Guide

The guide every agent session loads (Claude Code imports it through `CLAUDE.md`). It says what the app is, how to run it, and where the rules live (`› Workflow › Where the rules live`).

## Project Overview

The native iOS side of Mars Workbench. Today it is one app, **Dump**: it opens straight into a text field with the keyboard up and saves each entry on the phone first. It sends the entry to mars-workbench's API in the background once the phone is online.

Dump is for the owner alone: no sign-in, one fixed token built into the app. Later it grows into the native Mars Workbench (`design/spike/v1-dump-capture.md`).

## Tech Stack

- Language: Swift 6 (language mode 6: strict concurrency checking)
- UI: SwiftUI, iOS 17 and later, iPhone only
- Project file: XcodeGen (`project.yml` → `Dump.xcodeproj`, generated and ignored by git)
- Core logic: a Swift package, `DumpCore`, Foundation only, so it builds and tests on Linux too
- Tests: Swift Testing
- Formatting: `swift format` (`.swift-format`)
- CI: GitHub Actions. `DumpCore` and the doc checks run on Linux, the app build on macOS
- Repository checks: Node 24 scripts with no dependencies, so there is no `npm install`
- Server: mars-workbench's `POST /api/v1/dump-entries`

## Project Structure

Directory responsibilities only: for concrete file and type names, read the code.

```text
project.yml                 # XcodeGen: targets, settings, Info.plist keys
package.json                # Names the commands the shared harness runs; no dependencies
Config/                     # xcconfig: App.xcconfig (every build), Secrets.example.xcconfig (template of the ignored Secrets.xcconfig)
DumpApp/                    # The app target: SwiftUI views and everything that needs an iOS framework
Packages/DumpCore/          # Everything else: entry rules, the outbox on disk, the API client, the send loop
test/                       # Map of the tests and their commands, in test/README.md
scripts/                    # The shared harness's checks
reviews/                    # The owner's code reviews, one file per PR
.claude/                    # What a Claude Code session works by; map in .claude/README.md
├── rules/common/           # Rules every project shares
└── rules/project/          # This app's own rules
design/
├── specs/                  # One spec per screen: what the app does, as flows
└── spike/                  # Open questions and what was decided
docs/tracker.md             # What is still open
```

## Workflow

### Session start

- Read `design/specs/<screen>.md` before changing what the app does, and the spike behind it when the spec isn't enough.
- On Linux, download the Swift release for the container's Ubuntu from swift.org (`/api/v1/install/releases.json` lists them) and put its `usr/bin` on `PATH`.

### Where the rules live

`paths:` at the top of a file in `.claude/rules/` lists the files its rules are for. Claude Code loads the ones with no `paths:` when the session starts:

- `.claude/rules/common/owner.md`: how a session talks with the owner
- `.claude/rules/common/issues-and-prs.md`: issues, branches, pushes, merges and PR descriptions
- `.claude/rules/common/workflow.md`: when to write a spike, how UI is made, and when each subagent runs
- `.claude/rules/project/workflow.md`: what a cloud session can build, and spikes that need the server

Read the others before you edit:

| Before you edit… | Read first |
| --- | --- |
| code (`.swift`), `project.yml`, `Config/` | `.claude/rules/project/code.md`, `.claude/rules/project/layers.md` and `.claude/rules/common/code-style.md › General` |
| a view | `.claude/rules/project/design.md` too |
| a test | `.claude/rules/common/tests.md › Every test` and `.claude/rules/project/tests.md` |
| a spec (`design/specs/`) | `.claude/rules/project/specs.md` |
| a spike (`design/spike/`) | `.claude/rules/common/spikes.md` |
| a mockup (`design/mockup/`) | `.claude/rules/common/mockups.md` and `.claude/rules/project/design.md` |
| `reviews/`, or addressing the owner's review on a PR | `.claude/rules/common/reviews.md` |
| a rule, to add or change one | `.claude/rules/common/adding-a-rule.md` |
| any doc (a `.md` file) | `.claude/rules/common/doc-style.md` |

### Where built UI shows

The app itself shows all built UI: in the Simulator or on the owner's iPhone, and each view in its `#Preview` in Xcode. There is no Vercel preview, so the owner accepts UI on the phone. No browser opens the app, so `ui-verifier` doesn't run here.

### Shared harness

`mars-harness` holds the original of every file the projects share (`.claude/README.md › Shared or this project's own`). `.claude/harness-version` names the commit they match. [Its README](https://github.com/Marsuu1994/mars-harness#updating) says how an update runs.

## Commands

```bash
npm run format       # swift format, in place
npm run check        # Formatting and the docs' style: what to run before a push
npm test             # DumpCore's tests (Mac or Linux)
xcodegen generate    # Dump.xcodeproj + DumpApp/Info.plist from project.yml (Mac)
open Dump.xcodeproj  # then ⌘R to run in the Simulator or on the phone
xcodebuild build -project Dump.xcodeproj -scheme Dump -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO  # the app build CI runs (Mac)
```
