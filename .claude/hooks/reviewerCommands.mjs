/**
 * This hook holds three reviewer agents to reading: write-spec-reviewer,
 * implement-spec-reviewer and doc-reviewer. `.claude/settings.json`
 * wires this script as a PreToolUse hook. Claude Code runs it before every
 * shell command of a session opened on this repository alone, with the call
 * as JSON on standard input. It refuses the command when the script exits
 * with 2.
 *
 * The hook lets a command through at once when its caller is none of the
 * three reviewers. A reviewer may run only its own commands in the list
 * below, which show the change or run its check. The hook refuses any other
 * command and gives that list as the reason, so the reviewer can't run a
 * test, a build or a browser.
 *
 * Claude Code doesn't run this hook in a claude.ai project's cloud thread, or
 * in a cloud session with several repositories. There, only the reviewer's own
 * definition in `.claude/agents/` tells it what it may run. So a change to the
 * list below changes those definitions too.
 * https://code.claude.com/docs/en/settings#settings-in-cloud-sessions
 *
 * Workaround (Claude Code): the hook lives in the project's settings, not in
 * each reviewer's own frontmatter. In a cloud session, Claude Code never ran
 * a hook declared there, on 2.1.333 and again on 2.1.353, so a reviewer could
 * run any command.
 */
import {readFileSync} from 'node:fs';

/** The git commands that show a change, which every reviewer here may run */
const READ_GIT = ['git diff', 'git show', 'git log'];

/**
 * The subagents this hook holds, by the `name` in their definitions, and
 * what each may run, each command on its own, with any arguments.
 */
const ALLOWED_COMMANDS_BY_AGENT = {
  'write-spec-reviewer': [...READ_GIT, 'npm run check:spec'],
  'implement-spec-reviewer': [...READ_GIT, 'npm run check:spec'],
  'doc-reviewer': [...READ_GIT, 'npm run check:docs'],
};

/**
 * Chaining, pipes, substitution and redirection would let a second command
 * ride along with an allowed one, so a command holding any of them is
 * refused whole.
 */
const SHELL_SYNTAX = /[;&|`$()<>\\\n]/;

/** git's `--output` writes a file, and the reviewer writes nothing. */
const WRITES_A_FILE = /(^|\s)--output(=|\s|$)/;

/** Why a command is refused, or null when the reviewer may run it. */
const refusal = (command, allowedCommands) => {
  const trimmed = command.trim();
  const isAllowed = allowedCommands.some(
    allowed => trimmed === allowed || trimmed.startsWith(`${allowed} `),
  );
  if (!isAllowed) return 'it is not one of the commands the reviewer may run';
  if (SHELL_SYNTAX.test(trimmed)) {
    return 'it chains, pipes, substitutes or redirects; run one plain command';
  }
  if (WRITES_A_FILE.test(trimmed)) return 'it writes a file';
  return null;
};

// `agent_type` is the calling subagent's name, and absent in a main session.
const {
  tool_name: toolName,
  tool_input: toolInput,
  agent_type: agentType,
} = JSON.parse(readFileSync(0, 'utf8'));

const allowedCommands = ALLOWED_COMMANDS_BY_AGENT[agentType];
const reason =
  allowedCommands && toolName === 'Bash'
    ? refusal(String(toolInput?.command ?? ''), allowedCommands)
    : null;

if (reason) {
  console.error(
    `Refused: ${reason}. The reviewer reads and runs no test: its shell runs only ${allowedCommands.map(command => `\`${command}\``).join(', ')}, each alone, with arguments. Read files with Read, Glob and Grep. When reading can't settle something, mark it UNSURE and name the check for the main session to run.`,
  );
  process.exit(2);
}
