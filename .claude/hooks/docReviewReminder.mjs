/**
 * Reminds a session to run `doc-reviewer` when it pushes a branch that
 * changes a rule doc. `.claude/settings.json` wires this script as a
 * PreToolUse hook on shell commands: Claude Code runs it before each one,
 * with the call as JSON on standard input, and adds what the script prints
 * to the session's context.
 *
 * The reminder doesn't block the push: `check:doc-review` in CI is what
 * fails a PR whose rule docs the reviewer hasn't passed
 * (`.claude/rules/common/workflow.md › Subagents`). It fires only in a main session, before a `git push`, and
 * only when the branch changes a rule doc against `origin/main`.
 */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {isRuleDoc} from '../../scripts/docReview.mts';

const BASE_BRANCH = 'origin/main';
const GIT_PUSH = /\bgit\b[^\n;&|]*\bpush\b/;

const REMINDER = paths =>
  [
    `This push changes rule docs: ${paths.join(', ')}.`,
    "Run `doc-reviewer` on them before the push, if it hasn't passed them yet.",
    'Once it passes, the PR description says `Doc review: PASS at <commit>` (`.claude/rules/common/workflow.md › Subagents`).',
  ].join(' ');

const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });

/** The rule docs the branch changes against main, or none when git can't tell */
const changedRuleDocs = () => {
  try {
    const base = git('merge-base', BASE_BRANCH, 'HEAD').trim();
    return git('diff', '--name-only', base, 'HEAD')
      .split('\n')
      .filter(path => path !== '' && isRuleDoc(path));
  } catch {
    return [];
  }
};

// `agent_type` is the calling subagent's name, and absent in a main session.
const {
  tool_name: toolName,
  tool_input: toolInput,
  agent_type: agentType,
} = JSON.parse(readFileSync(0, 'utf8'));

const command = String(toolInput?.command ?? '');
if (!agentType && toolName === 'Bash' && GIT_PUSH.test(command)) {
  const paths = changedRuleDocs();
  if (paths.length > 0) {
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          additionalContext: REMINDER(paths),
        },
      }),
    );
  }
}
