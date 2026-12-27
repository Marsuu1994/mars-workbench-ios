/**
 * `npm run check:doc-growth` (the Doc growth workflow, on every pull
 * request): a doc may grow past the word budget `main` sets for it only with
 * the owner's approval (scripts/docBudgets.mts).
 *
 * It reads the budget table from where the branch left `main`, not from the
 * branch, so a branch that raises its own table still needs the approval.
 * The approval is a line in the PR description, which the session writes
 * once the owner approves in words (GROWTH_APPROVAL_LINE). A doc that table
 * has no limit for is held to its cap on the branch.
 *
 * The workflow passes the description in PR_BODY. Locally, with no
 * description to read, it lists the docs that will need the approval and
 * passes.
 */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {
  GROWTH_APPROVAL_LINE,
  countWords,
  findGrowthPastBase,
  isGrowthApproved,
  type BudgetTable,
} from './docBudgets.mts';
import {isCheckedDoc} from './docStyle.mts';

const TABLE_PATH = 'scripts/docBudgets.json';
const DEFAULT_BASE_BRANCH = 'origin/main';

const git = (...args: string[]) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

const baseName = process.env.DOCS_BASE ?? DEFAULT_BASE_BRANCH;
let base: string;
try {
  base = git('merge-base', baseName, 'HEAD').trim();
} catch {
  console.error(
    `check:doc-growth: can't find where this branch left ${baseName}. ` +
      'Fetch it, or name a base in DOCS_BASE. The check fails rather than check nothing.',
  );
  process.exit(1);
}

const readTable = (source: string): BudgetTable => JSON.parse(source);
const branchTable = readTable(readFileSync(TABLE_PATH, 'utf8'));
let baseTable: BudgetTable;
try {
  baseTable = readTable(git('show', `${base}:${TABLE_PATH}`));
} catch {
  // The branch that brings the budgets in has no table on main to read.
  console.warn(
    `check:doc-growth: ${base.slice(0, 7)} has no ${TABLE_PATH}; the budgets begin on this branch, so its own table counts.`,
  );
  baseTable = branchTable;
}

const docs = git('ls-files')
  .split('\n')
  .filter(isCheckedDoc)
  .map(path => ({path, words: countWords(readFileSync(path, 'utf8'))}));

const grown = findGrowthPastBase(baseTable, branchTable, docs);
if (grown.length === 0) {
  console.warn(
    `check:doc-growth: no doc grows past main's budgets (${docs.length} docs read).`,
  );
  process.exit(0);
}

const listing = grown
  .map(
    ({path, words, limit}) => `- ${path}: ${words} words, main allows ${limit}`,
  )
  .join('\n');

const description = process.env.PR_BODY;
if (description === undefined) {
  console.warn(
    `check:doc-growth: these docs grow past main's budgets, and the PR description needs "${GROWTH_APPROVAL_LINE}" once the owner approves:\n${listing}`,
  );
  process.exit(0);
}

if (isGrowthApproved(description)) {
  console.warn(`check:doc-growth: the owner approved this growth:\n${listing}`);
  process.exit(0);
}

console.error(
  `check:doc-growth: these docs grow past main's budgets:\n${listing}\n\n` +
    `Each needs the owner's approval. Before asking, cut what can go without losing a fact. ` +
    `Once the owner approves in words, write "${GROWTH_APPROVAL_LINE}" on a line of its own in the PR description ` +
    `(\`.claude/rules/common/doc-style.md › BUDGET-2\`).`,
);
process.exit(1);
