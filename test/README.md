# Tests

The helpers the tests share, and the commands that run them. How a test is written: `.claude/rules/common/tests.md` and `.claude/rules/project/tests.md`.

The tests are in `Packages/DumpCore/Tests/DumpCoreTests/`. What they share is in `Fakes.swift` there: the fake server, the logs that record statuses and waits, and the helper that makes a temporary directory. The fake transport is in `DumpAPIClientTests.swift`.

## Commands

```bash
npm test                                      # DumpCore's tests (Mac or Linux)
swift test --package-path Packages/DumpCore --filter OutboxTests  # one suite
DUMP_E2E_BASE_URL=http://localhost:3000 DUMP_E2E_TOKEN=local-dev-token swift test --package-path Packages/DumpCore --filter EndToEnd  # against mars-workbench's npm run dev
```
