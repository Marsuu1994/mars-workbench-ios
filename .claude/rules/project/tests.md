---
paths:
  - "Packages/**/Tests/**"
  - "test/**"
---

# Project tests

What only this app's tests follow. How a test is written in any project is in `.claude/rules/common/tests.md › Every test`. Claude Code doesn't load that file for a Swift test, so read it before writing one.

- **`DumpCore` is tested. The app target isn't**: CI builds it, and the owner tries it on the phone.
- **Swift Testing** (`import Testing`, `@Test`, `#expect`), with one suite per type, in `Packages/DumpCore/Tests/DumpCoreTests/`.
- **What a test asserts**: what is in the outbox's folders, what the status says and what was sent, never which private function ran.
- **Fakes only at the edges** (`.claude/rules/project/layers.md`): `FakeSender`, `FakeTransport`, and a `sleep` that returns at once. The file system is real, in a fresh temporary directory per test.
- **The end-to-end suite** (`EndToEndTests`) runs the real client and outbox against a running mars-workbench. It is skipped unless `DUMP_E2E_BASE_URL` is set. The session runs it when a change touches the client, the wire format or the send loop (`test/README.md › Commands`).
- **A test names no spec item**, because the specs here have no IDs (`.claude/rules/project/specs.md`). Its name says what it proves.

## Displayed objects

The app has none (`.claude/rules/project/specs.md › This project's displayed objects`).
