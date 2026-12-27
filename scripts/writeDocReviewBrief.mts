/**
 * `npm run brief:doc-review`: writes the brief for a `doc-reviewer` round to
 * a file outside the repository, and prints that file's path. The brief is
 * (`.claude/agents/doc-reviewer.md › The brief`), all but the blanks that
 * only the session can fill in (scripts/docReviewBrief.mts).
 *
 * `-- --since <commit>` writes a later round's brief: only the lines the
 * branch changed after that commit, the one the last round reviewed.
 *
 * It reads commits, not the working tree, because a PASS names a commit. So
 * it stops when a rule doc has changes that aren't committed.
 *
 * It stops too when a check fails, because the round would only fail with it.
 * When it stops, it leaves no file, so an older brief is never sent.
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join} from 'node:path';
import {parseArgs} from 'node:util';
import {countWords} from './docBudgets.mts';
import {isRuleDoc} from './docReview.mts';
import {
  formatBrief,
  keepBranchRanges,
  parseChangedRanges,
  type CheckResult,
} from './docReviewBrief.mts';

const DEFAULT_BASE_BRANCH = 'origin/main';

/** The checks whose results the reviewer takes as given */
const CHECKS = [
  {
    name: 'check:docs',
    script: 'scripts/checkDocs.mts',
    args: ['--look-alikes'],
  },
  {
    name: 'check:doc-growth',
    script: 'scripts/checkDocGrowth.mts',
    args: [],
  },
];

const BRIEF_PATH = join(
  tmpdir(),
  `doc-review-brief-${basename(process.cwd())}.md`,
);
rmSync(BRIEF_PATH, {force: true});

const git = (...args: string[]) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

const stop = (message: string): never => {
  console.error(`brief:doc-review: ${message}`);
  process.exit(1);
};

/** The commit a name stands for, or a stop that says what to do. */
const resolveCommit = (args: string[], advice: string) => {
  try {
    return git(...args).trim();
  } catch {
    return stop(advice);
  }
};

const {since} = parseArgs({options: {since: {type: 'string'}}}).values;

const uncommitted = git('status', '--porcelain', '--untracked-files=all')
  .split('\n')
  .map(line => line.slice(3))
  .filter(isRuleDoc);
if (uncommitted.length > 0) {
  stop(`commit these rule docs first: ${uncommitted.join(', ')}.`);
}

const baseName = process.env.DOCS_BASE ?? DEFAULT_BASE_BRANCH;
const base = resolveCommit(
  ['merge-base', baseName, 'HEAD'],
  `can't find where this branch left ${baseName}. Fetch it, or name a base in DOCS_BASE.`,
);
const commit = git('rev-parse', 'HEAD').trim();
const lastReviewedCommit =
  since === undefined
    ? null
    : resolveCommit(
        ['rev-parse', '--verify', `${since}^{commit}`],
        `can't find the commit ${since}.`,
      );

const changedRanges = (from: string, path: string) =>
  parseChangedRanges(
    git('diff', '--unified=0', '--no-renames', from, commit, '--', path),
  );

const wordsAt = (revision: string, path: string) => {
  // A doc the branch adds or deletes isn't there at one of the two commits.
  const isThere = git('ls-tree', '--name-only', revision, '--', path) !== '';
  return isThere ? countWords(git('show', `${revision}:${path}`)) : 0;
};

const docs = git('diff', '--name-only', '--no-renames', base, commit)
  .split('\n')
  .filter(isRuleDoc)
  .map(path => {
    const sinceBase = changedRanges(base, path);
    return {
      path,
      wordsBefore: wordsAt(base, path),
      wordsNow: wordsAt(commit, path),
      ranges: lastReviewedCommit
        ? keepBranchRanges(changedRanges(lastReviewedCommit, path), sinceBase)
        : sinceBase,
    };
  })
  .filter(({ranges}) => ranges.length > 0);
if (docs.length === 0) {
  stop(
    `the branch changes no rule doc since ${lastReviewedCommit ?? base}, so there is nothing to review.`,
  );
}

const checks: CheckResult[] = CHECKS.map(({name, script, args}) => {
  const {status, stdout, stderr} = spawnSync(
    process.execPath,
    [script, ...args],
    {
      encoding: 'utf8',
    },
  );
  const output = `${stdout}${stderr}`;
  if (status !== 0) stop(`${name} fails; fix it before the review.\n${output}`);
  return {name, output};
});

writeFileSync(
  BRIEF_PATH,
  `${formatBrief({base, commit, lastReviewedCommit, docs, checks})}\n`,
);
console.log(`brief:doc-review: wrote ${BRIEF_PATH}. Fill in its blanks.`);
