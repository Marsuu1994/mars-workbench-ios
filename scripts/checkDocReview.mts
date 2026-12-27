/**
 * `npm run check:doc-review` (the Doc review workflow, on every pull
 * request): a PR that changes a rule doc says in its description that
 * `doc-reviewer` passed it, at a commit no later rule doc change follows
 * (scripts/docReview.mts). After a `PASS once replaced`, the replacements the
 * description lists may follow, and nothing else.
 *
 * The workflow passes the description in PR_BODY. Locally, with no
 * description to read, it lists the rule docs the branch changes and passes.
 */
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  applyReplacements,
  findReviewProblem,
  findReviewedCommit,
  isRuleDoc,
  parseReplacements,
} from './docReview.mts';

const DEFAULT_BASE_BRANCH = 'origin/main';

const git = (...args: string[]) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

const changedRuleDocsSince = (commit: string) =>
  git('diff', '--name-only', commit, 'HEAD')
    .split('\n')
    .filter(path => path !== '' && isRuleDoc(path));

/** A doc at a commit, or null when it isn't there */
const docAt = (commit: string, path: string) => {
  try {
    return git('show', `${commit}:${path}`);
  } catch {
    return null;
  }
};

/** The lines a change takes out and puts in, wherever in the doc they are */
const changedLinesOf = (before: string | null, after: string | null) => {
  const folder = mkdtempSync(join(tmpdir(), 'doc-review-'));
  try {
    const beforePath = join(folder, 'before.md');
    const afterPath = join(folder, 'after.md');
    writeFileSync(beforePath, before ?? '');
    writeFileSync(afterPath, after ?? '');
    // With --no-index, git exits 1 when the files differ.
    const {stdout} = spawnSync(
      'git',
      ['diff', '--no-index', '--unified=0', beforePath, afterPath],
      {encoding: 'utf8'},
    );
    const firstHunk = stdout.indexOf('\n@@');
    return firstHunk < 0
      ? ''
      : stdout
          .slice(firstHunk)
          .split('\n')
          .filter(line => /^[+-]/.test(line))
          .join('\n');
  } finally {
    rmSync(folder, {recursive: true});
  }
};

/**
 * The rule docs the PR changes that aren't what the reviewer passed: the
 * docs at that commit, with the replacements the description lists made in
 * them. When the branch has merged `main` since, a doc may hold `main`'s own
 * changes too, so then only what the PR itself changes in it has to match.
 */
const ruleDocsNotAsReviewed = (
  commit: string,
  body: string,
  base: string,
  changedRuleDocs: string[],
) => {
  const replacements = parseReplacements(body);
  const reviewedBase = git('merge-base', base, commit).trim();
  return changedRuleDocs.filter(path => {
    const reviewed = docAt(commit, path);
    const now = docAt('HEAD', path);
    const own = replacements.filter(replacement => replacement.path === path);
    const passed = reviewed === null ? null : applyReplacements(reviewed, own);
    if (own.length > 0 && passed === null) return true;
    if (passed === now) return false;
    if (reviewedBase === base || passed === null || now === null) return true;
    return (
      changedLinesOf(docAt(reviewedBase, path), passed) !==
      changedLinesOf(docAt(base, path), now)
    );
  });
};

const baseName = process.env.DOCS_BASE ?? DEFAULT_BASE_BRANCH;
let base: string;
try {
  base = git('merge-base', baseName, 'HEAD').trim();
} catch {
  console.error(
    `check:doc-review: can't find where this branch left ${baseName}. ` +
      'Fetch it, or name a base in DOCS_BASE. The check fails rather than check nothing.',
  );
  process.exit(1);
}

const changedRuleDocs = changedRuleDocsSince(base);
const description = process.env.PR_BODY;
if (description === undefined) {
  console.log(
    changedRuleDocs.length === 0
      ? 'check:doc-review: this branch changes no rule doc.'
      : `check:doc-review: this branch changes ${changedRuleDocs.length} rule docs, which need "Doc review: PASS at <commit>" in the PR description: ${changedRuleDocs.join(', ')}.`,
  );
  process.exit(0);
}

const reviewedCommit = findReviewedCommit(description);
let isReviewedCommitOnBranch = false;
let ruleDocsChangedSince: string[] = [];
if (reviewedCommit) {
  try {
    git('merge-base', '--is-ancestor', reviewedCommit, 'HEAD');
    isReviewedCommitOnBranch = true;
    ruleDocsChangedSince = ruleDocsNotAsReviewed(
      reviewedCommit,
      description,
      base,
      changedRuleDocs,
    );
  } catch {
    isReviewedCommitOnBranch = false;
  }
}

const problem = findReviewProblem({
  changedRuleDocs,
  reviewedCommit,
  isReviewedCommitOnBranch,
  ruleDocsChangedSince,
});
if (problem) {
  console.error(`check:doc-review: ${problem}`);
  process.exit(1);
}
console.log(
  changedRuleDocs.length === 0
    ? 'check:doc-review: this PR changes no rule doc.'
    : `check:doc-review: doc-reviewer passed the ${changedRuleDocs.length} rule docs at ${reviewedCommit}.`,
);
