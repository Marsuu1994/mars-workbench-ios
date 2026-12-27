import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {
  GROWTH_APPROVAL_LINE,
  countWords,
  findBudgetProblems,
  findGrowthPastBase,
  findLimit,
  isGrowthApproved,
  type BudgetTable,
} from './docBudgets.mts';

const TABLE: BudgetTable = {
  caps: [
    {kind: 'a skill', paths: ['.claude/skills/*/SKILL.md'], words: 800},
    {kind: 'the rulebook', paths: ['AGENTS.md'], words: 2500},
  ],
  descriptionCharacters: 600,
  baseline: {'AGENTS.md': 2900},
};

const SKILL = '.claude/skills/write-spec/SKILL.md';

describe('countWords', () => {
  it('counts words, leaves frontmatter and fenced code out, and counts a CJK character as half', () => {
    expect(countWords('One two three.\n\n```\nnot these words\n```\n')).toBe(3);
    expect(countWords('四个汉字 and two')).toBe(4);
    expect(countWords('---\npaths:\n  - "a/**"\n---\n\nOne two.\n')).toBe(2);
  });
});

describe('findLimit', () => {
  it("finds a doc's cap by its kind's pattern, a baseline before a cap, and no limit for a page's spec", () => {
    expect(findLimit(TABLE, SKILL)?.words).toBe(800);
    expect(findLimit(TABLE, '.claude/skills/a/b/SKILL.md')).toBeNull();
    expect(findLimit(TABLE, 'AGENTS.md')?.words).toBe(2900);
    expect(findLimit(TABLE, 'design/specs/home.md')).toBeNull();
  });
});

describe('findBudgetProblems', () => {
  it('BUDGET-1: passes a doc at its limit, and fails one a word over', () => {
    expect(
      findBudgetProblems(TABLE, [
        {path: SKILL, words: 800},
        {path: 'AGENTS.md', words: 2900},
      ]),
    ).toEqual([]);
    expect(
      findBudgetProblems(TABLE, [
        {path: SKILL, words: 801},
        {path: 'AGENTS.md', words: 2900},
      ]),
    ).toEqual([expect.objectContaining({path: SKILL})]);
  });

  it("BUDGET-1: fails a doc over its baseline, though the baseline is the branch's own", () => {
    expect(
      findBudgetProblems(TABLE, [{path: 'AGENTS.md', words: 2901}]),
    ).toHaveLength(1);
  });

  it('fails a baseline more than a tenth above its doc, and passes one within a tenth', () => {
    expect(
      findBudgetProblems(TABLE, [{path: 'AGENTS.md', words: 2700}]),
    ).toEqual([]);
    const [stale] = findBudgetProblems(TABLE, [
      {path: 'AGENTS.md', words: 2600},
    ]);
    expect(stale.message).toContain('lower the baseline to 2600');
  });

  it('fails a baseline kept for a doc now under its cap, or for a doc that is gone', () => {
    const [underCap] = findBudgetProblems(TABLE, [
      {path: 'AGENTS.md', words: 2400},
    ]);
    expect(underCap.message).toContain('delete its baseline');
    expect(findBudgetProblems(TABLE, [])).toEqual([
      expect.objectContaining({path: 'AGENTS.md'}),
    ]);
  });
});

describe('findGrowthPastBase', () => {
  it("lists the docs past main's limits, whatever the branch's own table says", () => {
    expect(
      findGrowthPastBase(TABLE, {...TABLE, baseline: {'AGENTS.md': 3000}}, [
        {path: 'AGENTS.md', words: 2950},
        {path: SKILL, words: 700},
        {path: 'design/specs/home.md', words: 9000},
      ]),
    ).toEqual([{path: 'AGENTS.md', words: 2950, limit: 2900}]);
  });

  it("holds a doc main has no limit for to the branch's cap, not to its baseline there", () => {
    const movedPath = '.claude/rules/common/moved.md';
    const branchTable: BudgetTable = {
      ...TABLE,
      caps: [
        ...TABLE.caps,
        {kind: 'a rule file', paths: ['.claude/rules/*/*.md'], words: 1200},
      ],
      baseline: {...TABLE.baseline, [movedPath]: 2000},
    };
    expect(
      findGrowthPastBase(TABLE, branchTable, [{path: movedPath, words: 1900}]),
    ).toEqual([{path: movedPath, words: 1900, limit: 1200}]);
  });
});

describe('isGrowthApproved', () => {
  it("BUDGET-2: approves a description that holds the owner's approval on a line of its own", () => {
    expect(
      isGrowthApproved(
        `Doc growth: AGENTS.md grows by 40 words.\n\n${GROWTH_APPROVAL_LINE}\n`,
      ),
    ).toBe(true);
    expect(isGrowthApproved(`${GROWTH_APPROVAL_LINE}.`)).toBe(true);
  });

  it('BUDGET-2: refuses a description with no approval line, or with the words only inside another sentence', () => {
    expect(isGrowthApproved('Doc growth: AGENTS.md grows by 40 words.')).toBe(
      false,
    );
    expect(
      isGrowthApproved(
        `Doc growth: AGENTS.md grows by 40 words, so it needs "${GROWTH_APPROVAL_LINE}".`,
      ),
    ).toBe(false);
  });
});

describe('the budget table', () => {
  it('names every baseline under a cap, so a frozen doc has a kind to come back to', () => {
    const table: BudgetTable = JSON.parse(
      readFileSync('scripts/docBudgets.json', 'utf8'),
    );
    for (const path of Object.keys(table.baseline)) {
      const limit = findLimit({...table, baseline: {}}, path);
      expect(limit, path).not.toBeNull();
    }
  });
});
