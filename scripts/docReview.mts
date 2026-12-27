/**
 * Whether a pull request's rule docs passed `doc-reviewer`, as pure
 * functions (`.claude/rules/common/workflow.md › Subagents`). scripts/checkDocReview.mts runs them.
 *
 * Once the reviewer passes a change, the PR description says
 * `Doc review: PASS at <commit>`. The check fails when a PR changes a rule
 * doc and its description has no such line, or when a rule doc changed after
 * that commit, so a review always covers the docs as they are.
 *
 * One kind of change may follow. When the reviewer's verdict is
 * `PASS once replaced`, its report gives the exact lines to replace. The
 * description then says `Doc review: PASS at <commit> once replaced:`, with
 * the reviewer's block under it:
 *
 *     ```diff
 *     --- AGENTS.md
 *     -the whole line as it reads at that commit
 *     +the whole line as it should read
 *     ```
 *
 * The check makes those replacements in the docs at that commit, and passes
 * only when the result is the docs as they are now, to the letter.
 */

/**
 * The rule docs, as `.claude/agents/doc-reviewer.md › The rule docs` lists
 * them. A page's spec, a spike and a review log are not among them.
 */
const RULE_DOCS = [
  /^AGENTS\.md$/,
  /(^|\/)README\.md$/,
  /^\.claude\/.*\.md$/,
  /^design\/design-language\/.*\.md$/,
  /^design\/[^/]+\.md$/,
];

/** Docs a README pattern would name, but the reviewer leaves alone */
const NOT_RULE_DOCS = [/(^|\/)node_modules\//];

export const isRuleDoc = (path: string) =>
  RULE_DOCS.some(pattern => pattern.test(path)) &&
  !NOT_RULE_DOCS.some(pattern => pattern.test(path));

const REVIEW_LINE =
  /^[ \t]*Doc review:\s*PASS at\s+`?([0-9a-f]{7,40})`?(?:[ \t]+once replaced:?)?[ \t]*$/im;

/** The review line of a `PASS once replaced`, and the block right under it */
const REPLACED_REVIEW =
  /^[ \t]*Doc review:\s*PASS at\s+`?[0-9a-f]{7,40}`?[ \t]+once replaced:?[ \t]*\n\s*```diff\n([\s\S]*?)^```[ \t]*$/im;

/** GitHub may send a description with Windows line ends. */
const withUnixLineEnds = (text: string) => text.replaceAll('\r\n', '\n');

/** The commit the description says the reviewer passed, or null when it says none. */
export const findReviewedCommit = (description: string) =>
  withUnixLineEnds(description).match(REVIEW_LINE)?.[1] ?? null;

/** Whole lines that stand together in one doc, and what they become */
export interface Replacement {
  path: string;
  before: string[];
  after: string[];
}

/**
 * The replacements the description lists under its review line, or none. A
 * run of `-` lines and the `+` lines after it make one replacement.
 */
export const parseReplacements = (description: string): Replacement[] => {
  const block = withUnixLineEnds(description).match(REPLACED_REVIEW)?.[1] ?? '';
  const replacements: Replacement[] = [];
  let path = '';
  let current: Replacement | null = null;
  for (const line of block.split('\n')) {
    const text = line.slice(1);
    if (line.startsWith('--- ')) {
      path = line.slice('--- '.length).trim();
      current = null;
    } else if (line.startsWith('-')) {
      if (!current || current.after.length > 0) {
        current = {path, before: [], after: []};
        replacements.push(current);
      }
      current.before.push(text);
    } else if (line.startsWith('+') && current) {
      current.after.push(text);
    } else {
      current = null;
    }
  }
  return replacements;
};

/**
 * A doc with its replacements made, or null when one can't be: its lines
 * aren't in the doc, or stand in more than one place.
 */
export const applyReplacements = (
  markdown: string,
  replacements: Replacement[],
): string | null => {
  let lines = markdown.split('\n');
  for (const {before, after} of replacements) {
    const starts = lines.flatMap((_, start) =>
      before.every((line, offset) => lines[start + offset] === line)
        ? [start]
        : [],
    );
    if (starts.length !== 1) return null;
    const [start] = starts;
    lines = [
      ...lines.slice(0, start),
      ...after,
      ...lines.slice(start + before.length),
    ];
  }
  return lines.join('\n');
};

export interface DocReviewInput {
  /** The rule docs the PR changes, against where it left `main` */
  changedRuleDocs: string[];
  /** The commit the description names, or null */
  reviewedCommit: string | null;
  /** Whether that commit is on this branch; false when it names none */
  isReviewedCommitOnBranch: boolean;
  /**
   * The rule docs that differ from that commit's, once the replacements the
   * description lists are made in them
   */
  ruleDocsChangedSince: string[];
}

/** Why the review doesn't hold, or null when it does. */
export const findReviewProblem = ({
  changedRuleDocs,
  reviewedCommit,
  isReviewedCommitOnBranch,
  ruleDocsChangedSince,
}: DocReviewInput): string | null => {
  if (changedRuleDocs.length === 0) return null;
  if (!reviewedCommit) {
    return `this PR changes ${changedRuleDocs.length} rule docs (${changedRuleDocs.join(', ')}), and its description has no "Doc review: PASS at <commit>" line. Run doc-reviewer, then add the line.`;
  }
  if (!isReviewedCommitOnBranch) {
    return `the description's "Doc review: PASS at ${reviewedCommit}" names no commit on this branch.`;
  }
  if (ruleDocsChangedSince.length > 0) {
    return `rule docs changed after ${reviewedCommit}, the commit doc-reviewer passed: ${ruleDocsChangedSince.join(', ')}. Run doc-reviewer on them, then update the line. After a "PASS once replaced", make the reviewer's replacements to the letter, and copy its block under the line.`;
  }
  return null;
};
