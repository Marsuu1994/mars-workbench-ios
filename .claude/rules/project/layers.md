---
paths:
  - "DumpApp/**"
  - "Packages/**"
---

# Layers

Where this app's code goes, and what each layer may do.

- **`DumpCore` holds every rule, and the app target holds only what needs iOS.**
  - The package holds the entry rules, the outbox on disk, the API client, and the send loop with its retries. They are tested there.
  - The app target holds the SwiftUI views, the iOS-only edges and the wiring between them. The edges are `NWPathMonitor`, `BGTaskScheduler`, `UIApplication`, `URLSession`'s wiring and Info.plist values.
  - Bad: a view deciding whether an entry is too long. Good: the Dump button disabled by `EntryRules.content(from:)`.
- **The edges are protocols in `DumpCore`, so tests stand in for them.** The server is `DumpSending`, HTTP is `HTTPTransport`, and time is a `sleep` closure.
- **The server's rules are the server's.** The app repeats a rule, such as an entry's length or the batch limit, only so it never sends what the server refuses. The code names where the rule comes from in mars-workbench, and both change together. The server stays the one that enforces it.
- **The phone never loses an entry.** Nothing written down is deleted until the server has accepted it. What the server refuses is moved aside, never deleted. A change to the outbox keeps this, and its tests check it.
- **Views stay thin.** A view reads state and calls one function per action. Anything with a rule in it moves to `DumpCore`.
- **State** shared across views is one `@Observable` class, passed down with `.environment(…)`. A view's own state is `@State`.
