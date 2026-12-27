import {describe, expect, it} from 'vitest';
import {
  applyReplacements,
  findReviewProblem,
  findReviewedCommit,
  isRuleDoc,
  parseReplacements,
} from './docReview.mts';

describe('isRuleDoc', () => {
  it('reads AGENTS.md, any README, the .claude docs, the design language and the docs directly in design/ as rule docs', () => {
    for (const path of [
      'AGENTS.md',
      'README.md',
      'src/components/site/drawings/README.md',
      '.claude/rules/common/doc-style.md',
      '.claude/skills/write-spec/SKILL.md',
      'design/design-language/themes.md',
      'design/baseline.md',
    ]) {
      expect(isRuleDoc(path), path).toBe(true);
    }
  });

  it('leaves out a page spec, a spike, a review log and code', () => {
    for (const path of [
      'design/specs/home.md',
      'design/spike/doc-style-ratchet.md',
      'reviews/pr-149.md',
      'scripts/docStyle.mts',
    ]) {
      expect(isRuleDoc(path), path).toBe(false);
    }
  });
});

describe('findReviewedCommit', () => {
  it('reads the commit from the line, with or without code marks', () => {
    expect(findReviewedCommit('Intro.\n\nDoc review: PASS at 5d2e977\n')).toBe(
      '5d2e977',
    );
    expect(findReviewedCommit('Doc review: PASS at `5d2e977ca8`')).toBe(
      '5d2e977ca8',
    );
  });

  it('reads no commit from a FAIL, or from a line that only mentions a review', () => {
    expect(findReviewedCommit('Doc review: FAIL at 5d2e977')).toBeNull();
    expect(findReviewedCommit('The doc review passed at 5d2e977.')).toBeNull();
  });
});

const replacedReview = [
  'Checks pass.',
  '',
  'Doc review: PASS at 5d2e977 once replaced:',
  '',
  '```diff',
  '--- AGENTS.md',
  '-- Old bullet.',
  '+- New bullet.',
  '-One line.',
  '+Its first half.',
  '+Its second half.',
  '--- test/README.md',
  '-A line to drop.',
  '```',
  '',
  'Doc growth: more words.',
].join('\n');

describe('parseReplacements', () => {
  const replacements = [
    {path: 'AGENTS.md', before: ['- Old bullet.'], after: ['- New bullet.']},
    {
      path: 'AGENTS.md',
      before: ['One line.'],
      after: ['Its first half.', 'Its second half.'],
    },
    {path: 'test/README.md', before: ['A line to drop.'], after: []},
  ];

  it('reads the commit and each replacement of a PASS once replaced', () => {
    expect(findReviewedCommit(replacedReview)).toBe('5d2e977');
    expect(parseReplacements(replacedReview)).toEqual(replacements);
  });

  it('reads a description with Windows line ends', () => {
    const description = replacedReview.replaceAll('\n', '\r\n');
    expect(findReviewedCommit(description)).toBe('5d2e977');
    expect(parseReplacements(description)).toEqual(replacements);
  });

  it('reads none after a plain PASS, or from a diff elsewhere in the description', () => {
    expect(
      parseReplacements(replacedReview.replace(' once replaced:', '')),
    ).toEqual([]);
    expect(
      parseReplacements(
        replacedReview.replace('replaced:\n', 'replaced:\n\nMore words.\n'),
      ),
    ).toEqual([]);
  });
});

describe('applyReplacements', () => {
  const replace = (before: string[], after: string[]) => [
    {path: 'AGENTS.md', before, after},
  ];

  it('replaces whole lines, and leaves every other line as it was', () => {
    expect(applyReplacements('a\nb\nc\n', replace(['b'], ['x', 'y']))).toBe(
      'a\nx\ny\nc\n',
    );
    expect(applyReplacements('a\nb\nc\n', replace(['a', 'b'], []))).toBe('c\n');
  });

  it('makes no replacement for lines the doc lacks, holds twice, or holds only as part of a line', () => {
    expect(applyReplacements('a\nb\n', replace(['x'], ['y']))).toBeNull();
    expect(applyReplacements('a\nb\na\n', replace(['a'], ['y']))).toBeNull();
    expect(applyReplacements('a line\n', replace(['a'], ['y']))).toBeNull();
  });
});

describe('findReviewProblem', () => {
  const reviewed = {
    changedRuleDocs: ['AGENTS.md'],
    reviewedCommit: '5d2e977',
    isReviewedCommitOnBranch: true,
    ruleDocsChangedSince: [],
  };

  it('passes a PR that changes no rule doc, with or without the line', () => {
    expect(
      findReviewProblem({
        ...reviewed,
        changedRuleDocs: [],
        reviewedCommit: null,
        isReviewedCommitOnBranch: false,
      }),
    ).toBeNull();
  });

  it('passes a review at a commit no rule doc change follows', () => {
    expect(findReviewProblem(reviewed)).toBeNull();
  });

  it('fails a PR that changes a rule doc with no line', () => {
    expect(
      findReviewProblem({
        ...reviewed,
        reviewedCommit: null,
        isReviewedCommitOnBranch: false,
      }),
    ).toMatch(/no "Doc review: PASS at <commit>" line/);
  });

  it('fails a commit that is not on the branch', () => {
    expect(
      findReviewProblem({...reviewed, isReviewedCommitOnBranch: false}),
    ).toMatch(/names no commit on this branch/);
  });

  it('fails a review that a later rule doc change made stale', () => {
    expect(
      findReviewProblem({...reviewed, ruleDocsChangedSince: ['AGENTS.md']}),
    ).toMatch(/changed after 5d2e977/);
  });
});
