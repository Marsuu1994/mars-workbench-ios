import {describe, expect, it} from 'vitest';
import {
  BLOCK_KIND,
  DOC_RULE,
  MAX_BLOCK_WIDTH,
  MAX_SENTENCE_WORDS,
  countTouchedBlocks,
  findDescriptionProblems,
  findHeadingProblems,
  findPointerProblems,
  findShapeProblems,
  findUntestedScriptRules,
  isCheckedDoc,
  parseChangedLines,
  parseDoc,
  sentenceWords,
  splitSentences,
  textWidth,
  withProjectDocs,
  type PointerTarget,
} from './docStyle.mts';

const PATH = 'docs/example.md';

/** Every line of a doc, as a change that rewrites the whole of it */
const allLines = (markdown: string) =>
  new Set(markdown.split('\n').map((_, index) => index + 1));

/** The rules a doc breaks when every line of it is changed */
const rulesBroken = (markdown: string) =>
  findShapeProblems(PATH, markdown, allLines(markdown)).map(({rule}) => rule);

/** A sentence of this many words, each one "word" */
const sentenceOf = (count: number) =>
  `${Array.from({length: count}, () => 'word').join(' ')}.`;

/** A block of exactly this width: short sentences, padded with x */
const blockOfWidth = (width: number) => {
  const sentence = 'Five words in a row. ';
  const repeated = sentence.repeat(Math.floor(width / sentence.length));
  return repeated + 'x'.repeat(width - repeated.length);
};

/** test/README.md's component helpers before #137: seven helpers in one bullet */
const BEFORE_137 =
  "- `component/`: the component tests' setup (the stylesheet, the starting theme, motion and pointer), the two screens and `resizeWindow`, which every resize from one screen to another goes through, the browser commands they call (the system's light or dark setting, reduced motion, holding the mouse button down, resting the pointer in a corner, a sideways swipe with a finger or on a trackpad, and putting back the page's zoom after a resize), each page's helpers for finding and measuring its parts, `carouselCards.tsx`, the section cards with three cases each that a box with more than one case is tested on, since no box on the site holds more than one, and `movingDrawing.ts`, which scrolls any drawing that moves in and out of the window and reads whether its clock moves on;";

/**
 * The same helpers after #137, a bullet each under one. The file nests the
 * browser commands a level deeper, past the two levels the rule allows; this
 * keeps them at two.
 */
const AFTER_137 = [
  "- `component/`: the component tests' helpers.",
  '  - `setup.ts`: the stylesheet, and what every test starts with: the theme, motion and the pointer.',
  "  - `mediaCommands.ts`: the system's light or dark setting, and reduced motion.",
  '  - `movingDrawing.ts`: scrolls any drawing that moves in and out of the window, and reads whether its clock moves on.',
].join('\n');

describe('parseDoc', () => {
  it('joins a wrapped paragraph and keeps a bullet apart from its sub-bullets', () => {
    const {blocks} = parseDoc(
      ['A paragraph', 'wrapped.', '', '- A bullet', '  - its sub-bullet'].join(
        '\n',
      ),
    );
    expect(
      blocks.map(({kind, text, listDepth}) => [kind, text, listDepth]),
    ).toEqual([
      [BLOCK_KIND.Paragraph, 'A paragraph wrapped.', 0],
      [BLOCK_KIND.Bullet, 'A bullet', 1],
      [BLOCK_KIND.Bullet, 'its sub-bullet', 2],
    ]);
  });

  it("counts a numbered list's sub-bullets, indented by 3, one level down", () => {
    const {blocks} = parseDoc(
      ['1. **First**', '   - its point', '     - deeper'].join('\n'),
    );
    expect(blocks.map(({listDepth}) => listDepth)).toEqual([1, 2, 3]);
  });

  it('reads no block in front matter, fenced code, a table, a quote or a comment', () => {
    const {blocks} = parseDoc(
      [
        '---',
        'description: a long line',
        '---',
        '```',
        'code',
        '```',
        '| a | b |',
        '> quoted',
        '<!-- a note -->',
        'Text.',
      ].join('\n'),
    );
    expect(blocks.map(({text}) => text)).toEqual(['Text.']);
  });
});

describe('textWidth and sentences', () => {
  it('counts a CJK character as 2 wide and half a word', () => {
    expect(textWidth('中文ab')).toBe(6);
    expect(sentenceWords('中文 two words')).toBe(3);
  });

  it('counts a link by its words and inline code as one token', () => {
    expect(textWidth('[ab](https://example.com/long/path)')).toBe(2);
    expect(textWidth('`a/very/long/path.ts`')).toBe('code'.length);
  });

  it('splits after a full stop and a space, but not after e.g. or a file name', () => {
    expect(
      splitSentences('See AGENTS.md now, e.g. here. Next one! 下一句。末句'),
    ).toEqual([
      'See AGENTS.md now, e.g. here.',
      'Next one!',
      '下一句。',
      '末句',
    ]);
  });
});

describe('findShapeProblems', () => {
  it('SHAPE-6: passes a block exactly as wide as the limit, and fails one a character wider', () => {
    expect(rulesBroken(blockOfWidth(MAX_BLOCK_WIDTH))).toEqual([]);
    expect(rulesBroken(blockOfWidth(MAX_BLOCK_WIDTH + 1))).toEqual([
      DOC_RULE.BlockLength,
    ]);
  });

  it('PLAIN-1: passes a sentence of the longest length, and fails one a word longer', () => {
    expect(rulesBroken(sentenceOf(MAX_SENTENCE_WORDS))).toEqual([]);
    expect(rulesBroken(sentenceOf(MAX_SENTENCE_WORDS + 1))).toEqual([
      DOC_RULE.SentenceLength,
    ]);
  });

  it('PLAIN-1: holds a Chinese sentence at 60 characters', () => {
    expect(rulesBroken(`${'字'.repeat(60)}。`)).toEqual([]);
    expect(rulesBroken(`${'字'.repeat(62)}。`)).toEqual([
      DOC_RULE.SentenceLength,
    ]);
  });

  it('SHAPE-4: fails a list three levels deep', () => {
    expect(rulesBroken(['- one', '  - two', '    - three'].join('\n'))).toEqual(
      [DOC_RULE.ListDepth],
    );
  });

  it('SHAPE-5: fails three paragraphs in a row, and passes two', () => {
    expect(rulesBroken(['One.', '', 'Two.'].join('\n'))).toEqual([]);
    expect(rulesBroken(['One.', '', 'Two.', '', 'Three.'].join('\n'))).toEqual([
      DOC_RULE.ParagraphRun,
      DOC_RULE.ParagraphRun,
      DOC_RULE.ParagraphRun,
    ]);
  });

  it("fails test/README.md's bullet before #137, and passes it after", () => {
    expect(rulesBroken(BEFORE_137)).toContain(DOC_RULE.BlockLength);
    expect(rulesBroken(AFTER_137)).toEqual([]);
  });

  it('checks only the blocks the change touches', () => {
    const markdown = [
      blockOfWidth(MAX_BLOCK_WIDTH + 50),
      '',
      '- A new bullet.',
    ].join('\n');
    expect(findShapeProblems(PATH, markdown, new Set([3]))).toEqual([]);
    expect(findShapeProblems(PATH, markdown, new Set([1]))).toHaveLength(1);
  });

  it('checks a sub-bullet the change touches, and not its parent', () => {
    const markdown = [
      `- ${blockOfWidth(MAX_BLOCK_WIDTH + 50)}`,
      '  - A new point.',
    ].join('\n');
    expect(findShapeProblems(PATH, markdown, new Set([2]))).toEqual([]);
  });

  it('checks the whole of a wrapped paragraph when a change touches one of its lines', () => {
    const long = blockOfWidth(MAX_BLOCK_WIDTH + 50);
    const markdown = [long.slice(0, 200), long.slice(200)].join('\n');
    expect(findShapeProblems(PATH, markdown, new Set([2]))).toHaveLength(1);
  });

  it('EX-2: lets an exempted block through, with its rule and a reason', () => {
    const markdown = [
      '<!-- doc-style: allow block-length — a table of contents in prose -->',
      blockOfWidth(MAX_BLOCK_WIDTH + 1),
    ].join('\n');
    expect(rulesBroken(markdown)).toEqual([]);
  });

  it('EX-2: fails an exemption with no reason, and one naming no rule', () => {
    const noReason = [
      '<!-- doc-style: allow block-length -->',
      blockOfWidth(MAX_BLOCK_WIDTH + 1),
    ].join('\n');
    expect(rulesBroken(noReason)).toEqual([
      DOC_RULE.Exemption,
      DOC_RULE.BlockLength,
    ]);
    const noRule = [
      '<!-- doc-style: allow everything — why not -->',
      'Text.',
    ].join('\n');
    expect(rulesBroken(noRule)).toEqual([DOC_RULE.Exemption]);
  });

  it('counts the blocks a change touches', () => {
    const markdown = ['One.', '', '- Two.', '- Three.'].join('\n');
    expect(countTouchedBlocks(markdown, new Set([3, 4]))).toBe(2);
    expect(countTouchedBlocks(markdown, new Set())).toBe(0);
  });
});

describe('findHeadingProblems', () => {
  it('SHAPE-2: passes one title and levels that step down one at a time', () => {
    expect(findHeadingProblems(PATH, '# T\n\n## A\n\n### B\n\n## C')).toEqual(
      [],
    );
  });

  it('SHAPE-2: fails a second title and a skipped level', () => {
    expect(
      findHeadingProblems(PATH, '# T\n\n#### Deep\n\n# Again').map(
        ({line}) => line,
      ),
    ).toEqual([5, 3]);
  });
});

describe('findPointerProblems', () => {
  const targets: PointerTarget[] = [
    {
      path: 'AGENTS.md',
      markdown: [
        '# Guide',
        '## Version Control',
        '- **Before every push**: run the checks.',
        '### Adding a rule',
      ].join('\n'),
    },
    {
      path: 'test/README.md',
      markdown: [
        '# Tests',
        '## Every test',
        '- **See it fail**: break it.',
      ].join('\n'),
    },
    {
      path: '.claude/skills/write-spec/SKILL.md',
      markdown: '# Write\n## 2. Write',
    },
    {
      path: 'design/specs/home.md',
      markdown: [
        '# Home',
        '- **ROLE-1** The header shows.',
        '| ID | Action |',
        '| --- | --- |',
        '| A1 | Open a section. |',
        '| *(pending)* A2 | Switch the theme. |',
      ].join('\n'),
    },
  ];
  const problemsIn = (path: string, text: string) =>
    findPointerProblems(path, text, [...targets, {path, markdown: text}]).map(
      ({message}) => message,
    );

  it('HOME-2: finds a heading, a heading under a heading, and a bold label', () => {
    expect(
      problemsIn(
        'docs/a.md',
        'See `AGENTS.md › Version Control › Before every push`, and `test/README.md › Every test › See it fail`.',
      ),
    ).toEqual([]);
  });

  it("HOME-2: finds a skill's step by the skill's name", () => {
    expect(problemsIn('docs/a.md', 'As `write-spec › 2. Write` says.')).toEqual(
      [],
    );
  });

  it('HOME-2: reads a pointer that starts at › in its own doc only', () => {
    const doc = '# A\n## Here\n### Deeper\n\n';
    expect(
      problemsIn('docs/a.md', `${doc}As \`› Here › Deeper\` says.`),
    ).toEqual([]);
    expect(
      problemsIn(
        'docs/a.md',
        `${doc}By \`test/README.md › Every test\` (\`› See it fail\`).`,
      ),
    ).toHaveLength(1);
  });

  it('HOME-2: fails a pointer that starts at a heading instead of a doc or ›', () => {
    const doc = '# A\n## Here\n### Deeper\n\n';
    expect(problemsIn('docs/a.md', `${doc}As \`Here › Deeper\` says.`)).toEqual(
      [expect.stringContaining('`› Here › Deeper`')],
    );
  });

  it('HOME-2: finds an ID by its bold label or in the first column of a table', () => {
    expect(
      problemsIn(
        'docs/a.md',
        'As `design/specs/home.md › ROLE-1` says, and `design/specs/home.md › A1` and `design/specs/home.md › A2`.',
      ),
    ).toEqual([]);
    expect(
      problemsIn('docs/a.md', '`design/specs/home.md › A3`.'),
    ).toHaveLength(1);
  });

  it('HOME-2: fails a heading the doc lacks, a doc that is not there, and words past the heading', () => {
    expect(problemsIn('docs/a.md', '`AGENTS.md › Layers`.')).toHaveLength(1);
    expect(problemsIn('docs/a.md', '`gone.md › Anything`.')).toHaveLength(1);
    expect(
      problemsIn('docs/a.md', '`AGENTS.md › Version Control says`.'),
    ).toHaveLength(1);
  });

  it('HOME-2: fails a pointer that is not whole in one pair of backticks', () => {
    expect(
      problemsIn('docs/a.md', 'AGENTS.md › Version Control.'),
    ).toHaveLength(1);
    expect(
      problemsIn('docs/a.md', '`AGENTS.md` › Version Control.'),
    ).toHaveLength(1);
    expect(
      problemsIn('docs/a.md', '[the guide](../AGENTS.md) › Adding a rule.'),
    ).toEqual([
      expect.stringContaining('whole in one pair of backticks'),
      expect.stringContaining('a link to a doc or folder in the repository'),
    ]);
  });

  it('HOME-2: reads a whole-doc pointer, the path alone, and fails one that finds no doc', () => {
    expect(problemsIn('docs/a.md', 'Read `test/README.md` first.')).toEqual([]);
    expect(problemsIn('docs/a.md', 'Read `gone/README.md` first.')).toEqual([
      expect.stringContaining('no doc at gone/README.md'),
    ]);
    expect(problemsIn('design/specs/about.md', 'See `home.md`.')).toEqual([
      expect.stringContaining('design/specs/home.md'),
    ]);
  });

  it("HOME-2: reads the pointers in a table's rows", () => {
    const table = '| Before you edit | Read first |\n| --- | --- |\n';
    expect(
      problemsIn(
        'docs/a.md',
        `${table}| a test | \`test/README.md › Every test\` |`,
      ),
    ).toEqual([]);
    expect(
      problemsIn(
        'docs/a.md',
        `${table}| a test | \`test/README.md\` › Every test |`,
      ),
    ).toHaveLength(1);
  });

  it('HOME-2: fails a link to a doc or folder in the repository, and leaves web links and pictures alone', () => {
    expect(
      problemsIn('docs/a.md', 'See [the tests](../test/README.md).'),
    ).toEqual([expect.stringContaining('(../test/README.md)')]);
    expect(problemsIn('docs/a.md', 'See [mockups](./mockup/).')).toHaveLength(
      1,
    );
    expect(
      problemsIn(
        'docs/a.md',
        'See [the issue](https://github.com/owner/repo/issues/1) and ![a shot](./shot.png).',
      ),
    ).toEqual([]);
  });

  it("HOME-2: fails a doc's path from the pointing doc's own folder, and names the path from the root", () => {
    expect(problemsIn('design/specs/about.md', '`home.md › ROLE-1`.')).toEqual([
      expect.stringContaining('design/specs/home.md'),
    ]);
  });

  it('ignores every pointer in a spike, and the pointers of a block exempted from them', () => {
    expect(problemsIn('design/spike/old.md', 'AGENTS.md › Layers.')).toEqual(
      [],
    );
    expect(
      problemsIn(
        'docs/a.md',
        '<!-- doc-style: allow pointer — the form, not a pointer -->\nWrite `File › Heading` to point.',
      ),
    ).toEqual([]);
    expect(
      problemsIn('docs/a.md', 'Write `File › Heading` to point.'),
    ).toHaveLength(1);
  });
});

describe('withProjectDocs', () => {
  it('lets a doc point to a doc and a heading only a project holds, and still fails any other', () => {
    const targets = withProjectDocs(
      [{path: 'README.md', markdown: '# Shared\n\n## Updating'}],
      {'AGENTS.md': ['Session start'], 'README.md': ['Current State']},
    );
    const problemsOf = (pointer: string) =>
      findPointerProblems(PATH, `See \`${pointer}\`.`, targets);
    expect(problemsOf('AGENTS.md › Session start')).toEqual([]);
    expect(problemsOf('README.md › Current State')).toEqual([]);
    expect(problemsOf('README.md › Updating')).toEqual([]);
    expect(problemsOf('AGENTS.md › Commands')).toHaveLength(1);
  });
});

describe('parseChangedLines', () => {
  it("reads each file's added lines from a diff with no context", () => {
    const diff = [
      'diff --git a/AGENTS.md b/AGENTS.md',
      '--- a/AGENTS.md',
      '+++ b/AGENTS.md',
      '@@ -3 +3,2 @@',
      '-old',
      '+new',
      '+more',
      '@@ -10,2 +11 @@',
      '+one',
      'diff --git a/gone.md b/gone.md',
      '--- a/gone.md',
      '+++ /dev/null',
      '@@ -1 +0,0 @@',
    ].join('\n');
    expect(
      Object.fromEntries(
        [...parseChangedLines(diff)].map(([path, lines]) => [path, [...lines]]),
      ),
    ).toEqual({'AGENTS.md': [3, 4, 11]});
  });
});

describe('isCheckedDoc', () => {
  it('reads the docs, and leaves quoted reviews, drafts and frozen spikes alone', () => {
    expect(isCheckedDoc('AGENTS.md')).toBe(true);
    expect(isCheckedDoc('design/spike/doc-style-ratchet.md')).toBe(true);
    expect(isCheckedDoc('reviews/pr-138.md')).toBe(false);
    expect(isCheckedDoc('design/spike/archived/site-scaffold.md')).toBe(false);
    expect(isCheckedDoc('experiments/a-question/try1/report.md')).toBe(false);
    expect(isCheckedDoc('src/app/page.tsx')).toBe(false);
  });
});

describe('findDescriptionProblems', () => {
  const MAX_DESCRIPTION_LENGTH = 600;
  const AGENT = '.claude/agents/doc-reviewer.md';
  const agentWith = (description: string) =>
    [
      '---',
      'name: doc-reviewer',
      `description: ${description}`,
      '---',
      '',
      'Body.',
    ].join('\n');

  it("BUDGET-1: fails an agent's description over the limit when a change touches it, and passes one at the limit", () => {
    expect(
      findDescriptionProblems(
        AGENT,
        agentWith('x'.repeat(MAX_DESCRIPTION_LENGTH)),
        new Set([3]),
        MAX_DESCRIPTION_LENGTH,
      ),
    ).toEqual([]);
    expect(
      findDescriptionProblems(
        AGENT,
        agentWith('x'.repeat(MAX_DESCRIPTION_LENGTH + 1)),
        new Set([3]),
        MAX_DESCRIPTION_LENGTH,
      ),
    ).toEqual([
      expect.objectContaining({rule: DOC_RULE.DescriptionLength, line: 3}),
    ]);
  });

  it('leaves an untouched description alone, and any doc that is no skill or agent', () => {
    const long = agentWith('x'.repeat(MAX_DESCRIPTION_LENGTH + 1));
    expect(
      findDescriptionProblems(
        AGENT,
        long,
        new Set([6]),
        MAX_DESCRIPTION_LENGTH,
      ),
    ).toEqual([]);
    expect(
      findDescriptionProblems(
        'docs/a.md',
        long,
        new Set([3]),
        MAX_DESCRIPTION_LENGTH,
      ),
    ).toEqual([]);
  });
});

describe('findUntestedScriptRules', () => {
  const RULE_DOC = [
    '# Doc style',
    '',
    '- **PLAIN-1** (script) A sentence is at most 30 words.',
    '- **PLAIN-2** (llm) One idea per sentence.',
    '- **SHAPE-4** (script) Two list levels at most.',
  ].join('\n');

  it('passes when a test title names each (script) rule, and asks nothing of an (llm) rule', () => {
    expect(
      findUntestedScriptRules('rules.md', RULE_DOC, [
        "it('PLAIN-1: fails a long sentence', () => {});",
        'it("SHAPE-4: fails a deep list", () => {});',
      ]),
    ).toEqual([]);
  });

  it('fails a (script) rule no test title names, at its line', () => {
    expect(
      findUntestedScriptRules('rules.md', RULE_DOC, [
        "it('PLAIN-1: fails a long sentence', () => {}); // SHAPE-4",
      ]),
    ).toEqual([
      expect.objectContaining({
        path: 'rules.md',
        line: 5,
        rule: DOC_RULE.ScriptRuleTest,
      }),
    ]);
  });
});
