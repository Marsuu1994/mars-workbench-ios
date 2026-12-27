/**
 * Reminds a session how a spec change is made, the first time it edits a
 * file in `design/specs/`. `.claude/settings.json` wires this script as a
 * PreToolUse hook on the tools that edit a file. Claude Code runs it before
 * each edit, with the call as JSON on standard input, and adds what the
 * script prints to the session's context. Reading a spec, or naming it in a
 * shell command, doesn't fire the hook, so the one reminder isn't spent
 * before the session edits anything.
 *
 * A session can change a spec from a task that names no skill, such as a
 * harness issue, and then skip the skill and the reviewers
 * (`.claude/rules/common/workflow.md › Subagents`). The reminder doesn't block anything: it puts the rule in front
 * of the session at the moment it starts on a spec. It fires once a session,
 * so the context doesn't fill with copies, and never in a subagent, whose
 * brief already says what to do.
 */
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

/** Where the specs live, as an edited file's path names them */
const SPECS_DIR = 'design/specs/';

/** The tools that edit a file, whose `file_path` names it */
const EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

const REMINDER = [
  `This edits a file in ${SPECS_DIR}. A change to a spec's items goes through a skill (\`.claude/rules/common/workflow.md › UI Workflow\`).`,
  '`spec-and-build` takes a decided mockup whose spec outline has 20 lines or fewer, and any change no mockup drives.',
  'A design handoff takes the rest: `write-spec`, then `implement-spec`.',
  'Before the push, `write-spec-reviewer` checks the items, and `implement-spec-reviewer` checks the code that builds them and the tests that hold them (`.claude/rules/common/workflow.md › Subagents`).',
].join(' ');

/** Whether the call edits a file in the specs */
const editsSpecs = (toolName, toolInput) =>
  EDIT_TOOLS.includes(toolName) &&
  String(toolInput?.file_path ?? '').includes(SPECS_DIR);

// `agent_type` is the calling subagent's name, and absent in a main session.
const {
  session_id: sessionId,
  tool_name: toolName,
  tool_input: toolInput,
  agent_type: agentType,
} = JSON.parse(readFileSync(0, 'utf8'));

/** A file whose presence says this session has had the reminder */
const remindedMark = join(tmpdir(), `spec-change-reminder-${sessionId}`);

if (
  !agentType &&
  editsSpecs(toolName, toolInput) &&
  !existsSync(remindedMark)
) {
  writeFileSync(remindedMark, '');
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        additionalContext: REMINDER,
      },
    }),
  );
}
