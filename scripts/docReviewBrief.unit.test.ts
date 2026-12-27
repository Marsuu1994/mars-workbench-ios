import {describe, expect, it} from 'vitest';
import {
  formatBrief,
  keepBranchRanges,
  parseChangedRanges,
} from './docReviewBrief.mts';

const rangeAt = (start: number, count = 1) => ({
  before: {start, count},
  now: {start, count},
});

describe('parseChangedRanges', () => {
  it('reads where each change is, before and now', () => {
    const diff = [
      '--- a/AGENTS.md',
      '+++ b/AGENTS.md',
      '@@ -12,2 +12,3 @@ ## Workflow',
      '-old',
      '+new',
      '@@ -40 +41 @@',
      '@@ -50,2 +50,0 @@',
    ].join('\n');
    expect(parseChangedRanges(diff)).toEqual([
      {before: {start: 12, count: 2}, now: {start: 12, count: 3}},
      {before: {start: 40, count: 1}, now: {start: 41, count: 1}},
      {before: {start: 50, count: 2}, now: {start: 50, count: 0}},
    ]);
  });
});

describe('keepBranchRanges', () => {
  it("keeps a fix to the branch's own lines, and leaves out a change main brought", () => {
    const fix = rangeAt(12);
    const fromMain = rangeAt(80, 4);
    expect(keepBranchRanges([fix, fromMain], [rangeAt(10, 5)])).toEqual([fix]);
  });

  it('keeps a deletion the branch made since the last round', () => {
    const deletion = {
      before: {start: 30, count: 2},
      now: {start: 29, count: 0},
    };
    expect(keepBranchRanges([deletion], [deletion])).toEqual([deletion]);
  });
});

describe('formatBrief', () => {
  const firstRound = {
    base: 'aaaaaaa',
    commit: 'bbbbbbb',
    lastReviewedCommit: null,
    docs: [
      {
        path: 'AGENTS.md',
        wordsBefore: 100,
        wordsNow: 104,
        ranges: [
          {before: {start: 12, count: 2}, now: {start: 12, count: 3}},
          {before: {start: 30, count: 0}, now: {start: 32, count: 1}},
        ],
      },
    ],
    checks: [
      {name: 'check:docs', output: 'read 40 docs\n'},
      {name: 'check:doc-growth', output: 'no doc grows\n'},
    ],
  };

  it('gives the commits, each doc with its words and lines, and each check with its output', () => {
    const brief = formatBrief(firstRound);
    expect(brief).toContain('Round: first\nBase: aaaaaaa\n');
    expect(brief).toContain('Commit under review: bbbbbbb');
    expect(brief).toContain(
      [
        '- AGENTS.md: 100 words at the base, 104 now',
        '  - lines now: 12-14; before: 12-13',
        '  - lines now: 32; before: none',
      ].join('\n'),
    );
    expect(brief).toContain('check:docs: pass\n```text\nread 40 docs\n```');
    expect(brief).toContain(
      'check:doc-growth: pass\n```text\nno doc grows\n```',
    );
  });

  it('leaves a blank for each part only the session knows', () => {
    expect(formatBrief(firstRound).match(/^.*(?=: <fill in: )/gm)).toEqual([
      'Why the change is made',
      'Doc growth lines',
    ]);
  });

  it("names the last reviewed commit in a later round, and asks for that round's findings", () => {
    const brief = formatBrief({...firstRound, lastReviewedCommit: 'ccccccc'});
    expect(brief).toContain('Round: later; the last round reviewed ccccccc');
    expect(brief).toContain('with "before" at ccccccc:');
    expect(brief).toContain("The last round's findings: <fill in: ");
  });
});
