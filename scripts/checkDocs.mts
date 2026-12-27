/**
 * `npm run check:docs` (CI): the docs hold the doc style
 * (.claude/rules/common/doc-style.md). The checks themselves are pure, in
 * scripts/docStyle.mts.
 *
 * - The shape of every block this branch adds or edits, against where it
 *   left `main` (`git merge-base origin/main HEAD`), uncommitted changes
 *   included. `DOCS_BASE` names another base.
 * - The headings and the pointers of every doc.
 *
 * `-- --look-alikes` also prints the rule blocks that read most like each
 * changed one, for the doc-reviewer's brief. The CI job's summary always
 * lists them.
 *
 * It never passes by checking nothing: when it can't find the base, it
 * fails, and its first line says how many files and blocks it read.
 */
import {execFileSync} from 'node:child_process';
import {appendFileSync, existsSync, readFileSync} from 'node:fs';
import {
  countWords,
  findBudgetProblems,
  type BudgetTable,
} from './docBudgets.mts';
import {
  findLookAlikes,
  isRuleDoc,
  type ComparedBlock,
} from './docDuplicates.mts';
import {
  DOC_RULE,
  countTouchedBlocks,
  findDescriptionProblems,
  findHeadingProblems,
  findPointerProblems,
  findShapeProblems,
  findUntestedScriptRules,
  formatProblem,
  isCheckedDoc,
  parseChangedLines,
  parseDoc,
  withProjectDocs,
  type DocProblem,
  type ProjectDocs,
} from './docStyle.mts';

const DEFAULT_BASE_BRANCH = 'origin/main';

const git = (...args: string[]) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

const findBase = () => {
  const named = process.env.DOCS_BASE;
  try {
    return git('merge-base', named ?? DEFAULT_BASE_BRANCH, 'HEAD').trim();
  } catch {
    console.error(
      `check:docs: can't find where this branch left ${named ?? DEFAULT_BASE_BRANCH}. ` +
        'Fetch it (git fetch origin main), or name a base in DOCS_BASE. ' +
        'The check fails rather than check nothing.',
    );
    process.exit(1);
  }
};

const base = findBase();

// Mid-merge, git lists a conflicted file once per side of the conflict:
// read each doc once.
const trackedDocs = [
  ...new Set(
    git('ls-files', '--cached', '--others', '--exclude-standard').split('\n'),
  ),
].filter(isCheckedDoc);
const untracked = new Set(
  git('ls-files', '--others', '--exclude-standard')
    .split('\n')
    .filter(isCheckedDoc),
);

const docs = trackedDocs.map(path => ({
  path,
  markdown: readFileSync(path, 'utf8'),
}));

// A pointer may name any doc in the repository, a frozen spike included,
// though only the checked docs are read for their own pointers.
const heldDocs = [
  ...new Set(
    git('ls-files', '--cached', '--others', '--exclude-standard', '*.md').split(
      '\n',
    ),
  ),
]
  .filter(path => path !== '' && !path.includes('node_modules/'))
  .map(path => ({path, markdown: readFileSync(path, 'utf8')}));

// mars-harness lists the docs and headings that only the projects hold, so
// that a shared doc can point to them. A project has no such list.
const PROJECT_DOCS_PATH = 'scripts/projectDocs.json';
const projectDocs: ProjectDocs = existsSync(PROJECT_DOCS_PATH)
  ? JSON.parse(readFileSync(PROJECT_DOCS_PATH, 'utf8'))
  : {};
const pointerTargets = withProjectDocs(heldDocs, projectDocs);

const changedLines = parseChangedLines(
  git('diff', '--unified=0', '--no-color', '--no-renames', base, '--', '*.md'),
);
for (const path of untracked) {
  const lineCount = readFileSync(path, 'utf8').split('\n').length;
  changedLines.set(
    path,
    new Set(Array.from({length: lineCount}, (_, index) => index + 1)),
  );
}

let touchedBlocks = 0;
// The budgets, words and description lengths, from this branch's table.
const TABLE_PATH = 'scripts/docBudgets.json';
const table: BudgetTable = JSON.parse(readFileSync(TABLE_PATH, 'utf8'));

let touchedDocs = 0;
const problems: DocProblem[] = docs.flatMap(({path, markdown}) => {
  const lines = changedLines.get(path) ?? new Set<number>();
  const touched = countTouchedBlocks(markdown, lines);
  touchedBlocks += touched;
  if (touched > 0) touchedDocs++;
  return [
    ...findShapeProblems(path, markdown, lines),
    ...findHeadingProblems(path, markdown),
    ...findPointerProblems(path, markdown, pointerTargets),
    ...findDescriptionProblems(
      path,
      markdown,
      lines,
      table.descriptionCharacters,
    ),
  ];
});

// Each doc's word budget, against this branch's table.
const budgetProblems: DocProblem[] = findBudgetProblems(
  table,
  docs.map(({path, markdown}) => ({path, words: countWords(markdown)})),
).map(({path, message}) => ({
  path,
  line: 1,
  rule: DOC_RULE.Budget,
  message,
}));
problems.push(...budgetProblems);

// Every (script) rule is held by a script test that names its ID.
const RULE_DOC_PATH = '.claude/rules/common/doc-style.md';
const scriptTests = git('ls-files', 'scripts/*.unit.test.ts')
  .split('\n')
  .filter(path => path !== '')
  .map(path => readFileSync(path, 'utf8'));
problems.push(
  ...findUntestedScriptRules(
    RULE_DOC_PATH,
    readFileSync(RULE_DOC_PATH, 'utf8'),
    scriptTests,
  ),
);

// The rule-doc blocks elsewhere that read most like each changed one, for
// the doc-reviewer agent to judge. Reported, never failed.
const ruleBlocks = docs
  .filter(({path}) => isRuleDoc(path))
  .flatMap(({path, markdown}) =>
    parseDoc(markdown).blocks.map(({startLine, endLine, text}) => ({
      path,
      line: startLine,
      endLine,
      text,
    })),
  );
const changedRuleBlocks: ComparedBlock[] = ruleBlocks.filter(
  ({path, line, endLine}) => {
    const lines = changedLines.get(path);
    if (!lines) return false;
    for (let number = line; number <= endLine; number++) {
      if (lines.has(number)) return true;
    }
    return false;
  },
);
const lookAlikes = findLookAlikes(ruleBlocks, changedRuleBlocks);
const lookAlikeLines = lookAlikes.flatMap(
  ({block: {path, line}, lookAlikes: others}) => [
    `${path}:${line} reads like:`,
    ...others.map(
      ({block: {path: otherPath, line: otherLine, text}, similarity}) =>
        `  ${otherPath}:${otherLine} (${similarity.toFixed(2)}) ${text.slice(0, 80)}…`,
    ),
  ],
);
if (lookAlikeLines.length > 0 && process.argv.includes('--look-alikes')) {
  console.warn(
    `Look-alikes in other rule docs, for doc-reviewer to judge (not a failure):\n${lookAlikeLines.join('\n')}\n`,
  );
}

const summary =
  `check:docs: read ${docs.length} docs; the shape of ${touchedBlocks} changed ` +
  `blocks in ${touchedDocs} docs, against ${base.slice(0, 7)}.`;
console.warn(summary);

const summaryPath = process.env.GITHUB_STEP_SUMMARY;
if (summaryPath) {
  appendFileSync(
    summaryPath,
    [
      `## Doc style`,
      '',
      summary,
      '',
      ...(problems.length > 0
        ? problems.map(problem => `- ${formatProblem(problem)}`)
        : ['No problems.']),
      '',
      '### Look-alikes in other rule docs',
      '',
      'For the doc-reviewer agent to judge; never a failure.',
      '',
      '```text',
      ...(lookAlikeLines.length > 0 ? lookAlikeLines : ['none']),
      '```',
      '',
    ].join('\n'),
  );
}

if (problems.length > 0) {
  console.error(problems.map(formatProblem).join('\n'));
  console.error(
    `\n${problems.length} problems. The rules: .claude/rules/common/doc-style.md.`,
  );
  process.exit(1);
}
