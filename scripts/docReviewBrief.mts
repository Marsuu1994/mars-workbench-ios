/**
 * The brief for a `doc-reviewer` round, as pure functions
 * (`.claude/agents/doc-reviewer.md › The brief`).
 * scripts/writeDocReviewBrief.mts reads git and runs the checks for them.
 */

/** A run of lines. With a count of 0, nothing is there: the lines were added or deleted. */
export interface LineRange {
  start: number;
  count: number;
}

export interface ChangedRange {
  before: LineRange;
  now: LineRange;
}

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

/**
 * The changed ranges of one file, from its diff with no context
 * (`git diff --unified=0`).
 */
export const parseChangedRanges = (diff: string): ChangedRange[] =>
  diff.split('\n').flatMap(line => {
    const hunk = line.match(HUNK);
    if (!hunk) return [];
    const [, beforeStart, beforeCount = '1', nowStart, nowCount = '1'] = hunk;
    return [
      {
        before: {start: Number(beforeStart), count: Number(beforeCount)},
        now: {start: Number(nowStart), count: Number(nowCount)},
      },
    ];
  });

const lastLine = ({start, count}: LineRange) => start + Math.max(count, 1) - 1;

const overlaps = (left: LineRange, right: LineRange) =>
  left.start <= lastLine(right) && right.start <= lastLine(left);

/**
 * The ranges changed since the last round that the branch itself changed.
 * After the branch takes `main` in, the diff since the last round also holds
 * `main`'s own changes, which aren't this branch's to review.
 */
export const keepBranchRanges = (
  sinceLastRound: ChangedRange[],
  sinceBase: ChangedRange[],
): ChangedRange[] =>
  sinceLastRound.filter(({now}) =>
    sinceBase.some(({now: branchLines}) => overlaps(now, branchLines)),
  );

export interface ChangedRuleDoc {
  path: string;
  wordsBefore: number;
  wordsNow: number;
  ranges: ChangedRange[];
}

/** A check that passed: the command writes no brief while one fails */
export interface CheckResult {
  name: string;
  output: string;
}

export interface DocReviewBrief {
  /** Where the branch left `main` */
  base: string;
  /** The commit under review */
  commit: string;
  /** The commit the last round reviewed, or null in the first round */
  lastReviewedCommit: string | null;
  docs: ChangedRuleDoc[];
  checks: CheckResult[];
}

const formatLines = ({start, count}: LineRange) => {
  if (count === 0) return 'none';
  return count === 1 ? `${start}` : `${start}-${start + count - 1}`;
};

const formatDoc = ({path, wordsBefore, wordsNow, ranges}: ChangedRuleDoc) => [
  `- ${path}: ${wordsBefore} words at the base, ${wordsNow} now`,
  ...ranges.map(
    ({before, now}) =>
      `  - lines now: ${formatLines(now)}; before: ${formatLines(before)}`,
  ),
];

/**
 * The brief's text. What only the session knows is left as a `<fill in: …>`
 * blank, which the reviewer refuses when it is still there.
 */
export const formatBrief = ({
  base,
  commit,
  lastReviewedCommit,
  docs,
  checks,
}: DocReviewBrief): string =>
  [
    lastReviewedCommit
      ? `Round: later; the last round reviewed ${lastReviewedCommit}`
      : 'Round: first',
    `Base: ${base}`,
    `Commit under review: ${commit}`,
    '',
    `Rule docs changed, with "before" at ${lastReviewedCommit ?? base}:`,
    ...docs.flatMap(formatDoc),
    '',
    ...checks.flatMap(({name, output}) => [
      `${name}: pass`,
      '```text',
      output.trim(),
      '```',
      '',
    ]),
    "Why the change is made: <fill in: the issue's number, or the owner's words, each message quoted>",
    'Doc growth lines: <fill in: the PR description\'s "Doc growth:" lines, or "none">',
    ...(lastReviewedCommit
      ? [
          "The last round's findings: <fill in: each FAIL and UNSURE, and what the session did about it>",
        ]
      : []),
  ].join('\n');
