---
paths:
  - "**/*.swift"
  - "project.yml"
  - "Config/**"
---

# Project code

How this app's Swift is written. Where code goes is in `.claude/rules/project/layers.md`.

`.claude/rules/common/code-style.md` is written for TypeScript, and Claude Code doesn't load it for a Swift file. Three of its rules hold here too, so read them there before writing code: DRY, plain names, and workarounds as the last resort (`.claude/rules/common/code-style.md › General`).

## General

- **DRY in SwiftUI**: views that repeat with only data or colour differences become one parameterized view. A constant used in two places is defined once.
- **One type per file**, the file named after the type. Small private helpers of that type may share its file.
- **Names in a closure** say what they hold, as any variable does. `$0` is only for a closure of one short expression.
  - Bad: `ids.map { x in … }`.
  - Good: `batch.map(\.id)`.
- **No magic literals.** Fixed, non-user-facing literals, such as identifiers, durations, limits, keys and paddings, go into a named constant.
  - In the app target, the constant goes in `AppConstants`. In `DumpCore`, it is a `static let` on the type that owns it.
  - Bad: `.padding(12)`. Good: `AppConstants.composerPadding`.
- **No force unwrap (`!`) or force try (`try!`)** in app code or `DumpCore`'s sources. A value that can be missing is handled where it is read. Tests may force-unwrap a fixture they just built.
- **Errors**: a function that can fail `throws` when its caller can act on the failure. When the caller can't, as in a best-effort cleanup, the code uses `try?` with a comment on why ignoring is safe.
- **Doc comments**: every type has a `///` comment, and so has every function whose name doesn't say all it does. The comment says what it returns or does, and the case a caller wouldn't guess: what nil means, what it throws, what it skips.
- **Access control**: `DumpCore`'s API is `public` only where the app uses it. Everything else is internal, and tests reach it with `@testable import`.

## Enums

- **Branching is an exhaustive `switch`.** On our own enums there is no `default`, so a new case fails to compile until it is handled. On Apple's enums that aren't frozen, such as `ScenePhase`, `@unknown default` is required and does nothing.
- **A map over an enum is a `switch` in a computed property**, not a dictionary that can miss a case.

## Concurrency

- **Shared mutable state lives in an actor**, such as `Outbox`. State the UI reads lives on the main actor (`@MainActor @Observable`).
- **No locks, and no `@unchecked Sendable`.** The one exception is around an Apple type that is thread-safe but not marked so, with a comment saying which.
- **The UI is updated on the main actor.** Code off the main actor that changes what a view shows hops with `await MainActor.run { … }`.

## SwiftUI

- **Keep `body` an outline.** Conditional or long pieces become computed properties (`keyboardBar`) or a view of their own (`StatusHint`).
- **A closure passed to a modifier** is written on the modifier when it is empty or one line. A longer one becomes a named method.
- **User-facing copy** is in `Text("…")`, so it can be localized later.
- **Every view has a `#Preview`** with the state it needs.

## Project file

- **`project.yml` is the project.** `xcodegen generate` writes `Dump.xcodeproj` and `DumpApp/Info.plist`, and git ignores both. A change made in Xcode's project editor is lost at the next generate.
  - To add a file, create it under `DumpApp/`, where XcodeGen picks it up.
  - A setting, a capability or an Info.plist key changes in `project.yml`.
- **Secrets stay out of git.** The token and the signing team live in `Config/Secrets.xcconfig`, which git ignores. Its template, `Config/Secrets.example.xcconfig`, holds no real value.
- **A value in an xcconfig file is cut at `//`**, so a URL is written `https:/$()/host`, and the token is hex.

## Tooling

`swift format` owns formatting (`.swift-format`), so don't hand-tune spacing against it. CI checks it with `--strict`.
