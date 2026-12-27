/**
 * The doc style checks as pure text functions, so they can be tested without
 * touching files or git (.claude/rules/common/doc-style.md; the plan is in
 * mars-portfolio's design/spike/doc-style-ratchet.md). The command, `npm run check:docs`, is
 * scripts/checkDocs.mts.
 *
 * Two kinds of check:
 *
 * - Shape, on the blocks a change touches only (a ratchet): a block that is
 *   too long, a sentence that is too long, a list nested too deep, a run of
 *   paragraphs with no list or heading between them. Old blocks no change
 *   touches are left as they are.
 * - Structure, on every file: the heading levels, and every pointer: whole
 *   in backticks, and finding its heading (`AGENTS.md › Workflow › Session start`).
 */

/** The longest block, in width: a CJK character counts 2, any other 1. */
export const MAX_BLOCK_WIDTH = 300;

/** The longest sentence, in words: a CJK character counts half a word. */
export const MAX_SENTENCE_WORDS = 30;

/** The deepest list: a bullet and its sub-bullets, no deeper. */
export const MAX_LIST_DEPTH = 2;

/** The most paragraphs in a row with no list or heading between them. */
export const MAX_PARAGRAPH_RUN = 2;

/**
 * What each rule is called, in a problem and in an exemption. A constant
 * object, not an `enum`: Node runs this file by stripping its types, and
 * an `enum` isn't a type it can strip.
 */
export const DOC_RULE = {
  BlockLength: 'block-length',
  SentenceLength: 'sentence-length',
  ListDepth: 'list-depth',
  ParagraphRun: 'paragraph-run',
  HeadingLevel: 'heading-level',
  Pointer: 'pointer',
  Exemption: 'exemption',
  DescriptionLength: 'description-length',
  Budget: 'budget',
  ScriptRuleTest: 'script-rule-test',
} as const;
export type DocRule = (typeof DOC_RULE)[keyof typeof DOC_RULE];

/** The rules a block can be exempted from, by a comment on the line before it. */
const EXEMPTABLE_RULES: ReadonlySet<string> = new Set([
  DOC_RULE.BlockLength,
  DOC_RULE.SentenceLength,
  DOC_RULE.ListDepth,
  DOC_RULE.ParagraphRun,
  DOC_RULE.Pointer,
]);

/** Docs the checks leave alone: quoted words, drafts, frozen history. */
const SKIPPED_PATHS = [
  /^design\/mockup\//,
  /^design\/spike\/archived\//,
  /^experiments\/[^/]+\/try\d+\//,
  /^reviews\/pr-[^/]+\.md$/,
  /(^|\/)node_modules\//,
];

/**
 * Docs whose pointers aren't checked: a spike is a point-in-time proposal,
 * which quotes pointers as they stood, broken ones included.
 */
const POINTERS_SKIPPED_PATHS = [/^design\/spike\//];

/** Whether the doc style checks read this Markdown file at all. */
export const isCheckedDoc = (path: string) =>
  path.endsWith('.md') && !SKIPPED_PATHS.some(pattern => pattern.test(path));

/** Whether the pointer check reads this doc. */
const arePointersChecked = (path: string) =>
  !POINTERS_SKIPPED_PATHS.some(pattern => pattern.test(path));

export const BLOCK_KIND = {Paragraph: 'paragraph', Bullet: 'bullet'} as const;
export type BlockKind = (typeof BLOCK_KIND)[keyof typeof BLOCK_KIND];

/** A paragraph, or one bullet's own text without its sub-bullets. */
export interface Block {
  kind: BlockKind;
  /** 1-based, the first line and the last */
  startLine: number;
  endLine: number;
  /** Its text, its lines joined by spaces, the bullet's marker left out */
  text: string;
  /** 0 for a paragraph, 1 for a top-level bullet, 2 for its sub-bullet */
  listDepth: number;
  /** The exemption comment on the line before it, if any */
  exemption: Exemption | null;
}

export interface Exemption {
  line: number;
  rule: string;
  reason: string;
}

export interface Heading {
  line: number;
  level: number;
  text: string;
}

/** What a doc is made of, for the checks. */
export interface ParsedDoc {
  blocks: Block[];
  headings: Heading[];
  /** The bold names that open a bullet or a paragraph: `- **Name**: …` */
  boldLabels: string[];
}

export interface DocProblem {
  path: string;
  line: number;
  rule: DocRule;
  message: string;
}

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const LIST_ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+(.*)$/;
const TABLE_ROW = /^\s*\|/;
const QUOTE = /^\s*>/;
const HTML_COMMENT = /^\s*<!--.*-->\s*$/;
const EXEMPTION =
  /^\s*<!--\s*doc-style:\s*allow\s+(\S+)\s*(?:—|--)?\s*(.*?)\s*-->\s*$/;
const BOLD_LABEL = /^\s*(?:(?:[-*+]|\d+[.)])\s+)?\*\*(.+?)\*\*/;

/**
 * Splits a doc into its blocks and headings. Front matter, fenced code,
 * tables, quotes and HTML comments are no blocks.
 */
export const parseDoc = (markdown: string): ParsedDoc => {
  const lines = markdown.split('\n');
  const blocks: Block[] = [];
  const headings: Heading[] = [];
  const boldLabels: string[] = [];
  let current: Block | null = null;
  let inFence = false;
  let pendingExemption: Exemption | null = null;
  let firstLine = 0;
  // The indents of the open list levels: a bullet's depth is how many are
  // open once those at its indent or deeper close. A numbered list indents
  // its sub-bullets by 3, a bulleted one by 2, so depth can't be counted in
  // fixed steps of spaces.
  const listIndents: number[] = [];

  const closeBlock = () => {
    if (current) blocks.push(current);
    current = null;
  };

  // Front matter: a `---` first line, up to the next `---`.
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) firstLine = end + 1;
  }

  for (let index = firstLine; index < lines.length; index++) {
    const line = lines[index];
    const lineNumber = index + 1;

    if (FENCE.test(line)) {
      closeBlock();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const exemption = line.match(EXEMPTION);
    if (exemption) {
      closeBlock();
      pendingExemption = {
        line: lineNumber,
        rule: exemption[1],
        reason: exemption[2],
      };
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      closeBlock();
      listIndents.length = 0;
      headings.push({
        line: lineNumber,
        level: heading[1].length,
        text: heading[2],
      });
      continue;
    }

    if (
      line.trim() === '' ||
      TABLE_ROW.test(line) ||
      QUOTE.test(line) ||
      HTML_COMMENT.test(line)
    ) {
      closeBlock();
      continue;
    }

    const label = line.match(BOLD_LABEL);
    if (label) boldLabels.push(label[1]);

    const listItem = line.match(LIST_ITEM);
    if (listItem) {
      closeBlock();
      const indent = listItem[1].length;
      while (listIndents.length > 0 && listIndents.at(-1)! >= indent) {
        listIndents.pop();
      }
      listIndents.push(indent);
      current = {
        kind: BLOCK_KIND.Bullet,
        startLine: lineNumber,
        endLine: lineNumber,
        text: listItem[2].trim(),
        listDepth: listIndents.length,
        exemption: pendingExemption,
      };
      pendingExemption = null;
      continue;
    }

    const openBlock = current as Block | null;
    if (openBlock) {
      openBlock.text += ` ${line.trim()}`;
      openBlock.endLine = lineNumber;
      continue;
    }
    if (!/^\s/.test(line)) listIndents.length = 0;
    current = {
      kind: BLOCK_KIND.Paragraph,
      startLine: lineNumber,
      endLine: lineNumber,
      text: line.trim(),
      listDepth: 0,
      exemption: pendingExemption,
    };
    pendingExemption = null;
  }
  closeBlock();
  return {blocks, headings, boldLabels};
};

const CJK = /[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/u;

/**
 * The text as a reader reads it: a link keeps its words and drops its
 * address, a bare address and inline code count as one token, and the bold
 * and italic marks go.
 */
const readableText = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, 'url')
    .replace(/`[^`]*`/g, 'code')
    .replace(/[*_]{1,2}/g, '');

/** A block's width: a CJK character counts 2, any other character 1. */
export const textWidth = (text: string) =>
  [...readableText(text)].reduce(
    (width, character) => width + (CJK.test(character) ? 2 : 1),
    0,
  );

/** A CJK ideograph, which a sentence counts as half a word; its punctuation counts as none */
const CJK_IDEOGRAPH = /[\u3400-\u9fff\uf900-\ufaff]/u;

/** A sentence's length in words: a CJK ideograph counts half a word. */
export const sentenceWords = (sentence: string) => {
  const cjkCount = [...sentence].filter(character =>
    CJK_IDEOGRAPH.test(character),
  ).length;
  const latinWords = sentence
    .replace(new RegExp(CJK.source, 'gu'), ' ')
    .split(/\s+/)
    .filter(word => /[\p{L}\p{N}]/u.test(word)).length;
  return latinWords + cjkCount / 2;
};

/** Abbreviations whose full stop ends no sentence */
const ABBREVIATIONS = /\b(?:e\.g|i\.e|etc|vs|cf)\.$/i;

/** A block's sentences: split after `.`, `!` or `?` and a space, or after `。！？`. */
export const splitSentences = (text: string): string[] => {
  const readable = readableText(text);
  const sentences: string[] = [];
  let start = 0;
  for (let index = 0; index < readable.length; index++) {
    const character = readable[index];
    const next = readable[index + 1];
    const endsLatin =
      /[.!?]/.test(character) &&
      (next === undefined || next === ' ') &&
      !ABBREVIATIONS.test(readable.slice(start, index + 1));
    const endsCjk = /[。！？]/.test(character);
    if (endsLatin || endsCjk) {
      sentences.push(readable.slice(start, index + 1).trim());
      start = index + 1;
    }
  }
  sentences.push(readable.slice(start).trim());
  return sentences.filter(sentence => sentence !== '');
};

/** Whether a block takes in any of these lines. */
const touchesLines = (
  {startLine, endLine}: Block,
  lines: ReadonlySet<number>,
) => {
  for (let line = startLine; line <= endLine; line++) {
    if (lines.has(line)) return true;
  }
  return false;
};

/** A skill's or an agent's front matter, whose `description` has a length limit */
const DESCRIBED_DOCS = [
  /^\.claude\/skills\/[^/]+\/SKILL\.md$/,
  /^\.claude\/agents\/[^/]+\.md$/,
];

/**
 * A skill's or an agent's `description` over the limit, when a change
 * touches its line. Read in characters: Claude Code reads it to pick the
 * agent, and the owner reads it too.
 */
export const findDescriptionProblems = (
  path: string,
  markdown: string,
  changedLines: ReadonlySet<number>,
  maxLength: number,
): DocProblem[] => {
  if (!DESCRIBED_DOCS.some(pattern => pattern.test(path))) return [];
  const lines = markdown.split('\n');
  if (lines[0] !== '---') return [];
  const end = lines.indexOf('---', 1);
  for (let index = 1; index < end; index++) {
    const description = lines[index].match(/^description:\s*(.*)$/);
    if (!description || !changedLines.has(index + 1)) continue;
    const {length} = description[1];
    if (length > maxLength) {
      return [
        {
          path,
          line: index + 1,
          rule: DOC_RULE.DescriptionLength,
          message: `a description of ${length} characters, over ${maxLength}: say what it does and when to use it; the brief goes in the body.`,
        },
      ];
    }
  }
  return [];
};

/** How many blocks of a doc a change touches. */
export const countTouchedBlocks = (
  markdown: string,
  changedLines: ReadonlySet<number>,
) =>
  parseDoc(markdown).blocks.filter(block => touchesLines(block, changedLines))
    .length;

const isExempt = (block: Block, rule: DocRule) =>
  block.exemption?.rule === rule && block.exemption.reason !== '';

/**
 * The shape problems in the blocks a change touches: `changedLines` holds
 * the doc's added or edited lines, 1-based. A block that is exempted, with a
 * rule and a reason, is let through for that rule.
 */
export const findShapeProblems = (
  path: string,
  markdown: string,
  changedLines: ReadonlySet<number>,
): DocProblem[] => {
  const {blocks} = parseDoc(markdown);
  const problems: DocProblem[] = [];
  const report = (line: number, rule: DocRule, message: string) =>
    problems.push({path, line, rule, message});

  blocks.forEach((block, index) => {
    if (!touchesLines(block, changedLines)) return;
    const {startLine, text, listDepth, exemption} = block;

    if (exemption) {
      const {rule, line, reason} = exemption;
      if (!EXEMPTABLE_RULES.has(rule)) {
        report(
          line,
          DOC_RULE.Exemption,
          `"${rule}" is no rule an exemption can name (${[...EXEMPTABLE_RULES].join(', ')}).`,
        );
      } else if (reason === '') {
        report(
          line,
          DOC_RULE.Exemption,
          `the exemption from ${rule} gives no reason: write it after "—".`,
        );
      }
    }

    const width = textWidth(text);
    if (width > MAX_BLOCK_WIDTH && !isExempt(block, DOC_RULE.BlockLength)) {
      report(
        startLine,
        DOC_RULE.BlockLength,
        `this ${block.kind} is ${width} wide, over ${MAX_BLOCK_WIDTH}: split it into a list, or into bullets under a heading.`,
      );
    }

    if (!isExempt(block, DOC_RULE.SentenceLength)) {
      for (const sentence of splitSentences(text)) {
        const words = sentenceWords(sentence);
        if (words > MAX_SENTENCE_WORDS) {
          report(
            startLine,
            DOC_RULE.SentenceLength,
            `a sentence of ${words} words, over ${MAX_SENTENCE_WORDS}: "${sentence.slice(0, 60)}…". One idea per sentence.`,
          );
        }
      }
    }

    if (listDepth > MAX_LIST_DEPTH && !isExempt(block, DOC_RULE.ListDepth)) {
      report(
        startLine,
        DOC_RULE.ListDepth,
        `a list ${listDepth} levels deep, over ${MAX_LIST_DEPTH}: give the upper level a heading of its own.`,
      );
    }

    if (
      block.kind === BLOCK_KIND.Paragraph &&
      !isExempt(block, DOC_RULE.ParagraphRun)
    ) {
      const run = paragraphRunAround(blocks, index);
      if (run > MAX_PARAGRAPH_RUN) {
        report(
          startLine,
          DOC_RULE.ParagraphRun,
          `${run} paragraphs in a row, over ${MAX_PARAGRAPH_RUN}: make the points a list.`,
        );
      }
    }
  });
  return problems;
};

/**
 * How many paragraphs stand in a row with this one: neighbours that are
 * paragraphs and follow each other with nothing but blank lines between.
 */
const paragraphRunAround = (blocks: Block[], index: number) => {
  const isNextParagraph = (from: number, to: number) =>
    blocks[to]?.kind === BLOCK_KIND.Paragraph &&
    blocks[from].kind === BLOCK_KIND.Paragraph &&
    Math.abs(blocks[to].startLine - blocks[from].endLine) <= 2;
  let first = index;
  while (first > 0 && isNextParagraph(first, first - 1)) first--;
  let last = index;
  while (last < blocks.length - 1 && isNextParagraph(last, last + 1)) last++;
  return last - first + 1;
};

/** Heading problems in a whole doc: more than one `#`, or a level skipped. */
export const findHeadingProblems = (
  path: string,
  markdown: string,
): DocProblem[] => {
  const {headings} = parseDoc(markdown);
  const problems: DocProblem[] = [];
  const titles = headings.filter(({level}) => level === 1);
  for (const extra of titles.slice(1)) {
    problems.push({
      path,
      line: extra.line,
      rule: DOC_RULE.HeadingLevel,
      message: 'a second `#` heading: a doc has one title.',
    });
  }
  headings.forEach(({level, line}, index) => {
    const previous = headings[index - 1];
    if (previous && level > previous.level + 1) {
      problems.push({
        path,
        line,
        rule: DOC_RULE.HeadingLevel,
        message: `a level ${level} heading under a level ${previous.level} one: a level is skipped.`,
      });
    }
  });
  return problems;
};

/** A doc another can point to: its path, its headings and its bold labels. */
export interface PointerTarget {
  path: string;
  markdown: string;
}

/** The docs, and the headings in them, that a project holds and this repository doesn't */
export type ProjectDocs = Record<string, string[]>;

/** The docs held here, with each project doc's headings added to them. */
export const withProjectDocs = (
  targets: PointerTarget[],
  projectDocs: ProjectDocs,
): PointerTarget[] => {
  const markdownByPath = new Map(
    targets.map(({path, markdown}) => [path, markdown]),
  );
  for (const [path, headings] of Object.entries(projectDocs)) {
    const added = headings.map(heading => `## ${heading}`);
    markdownByPath.set(
      path,
      [markdownByPath.get(path) ?? '', ...added].join('\n\n'),
    );
  }
  return [...markdownByPath].map(([path, markdown]) => ({path, markdown}));
};

/** What a heading or a label is compared by: no marks, case or end punctuation. */
const normalized = (text: string) =>
  text
    .replace(/[`*_]/g, '')
    .replace(/[\s.:;,]+$/, '')
    .trim()
    .toLowerCase();

/**
 * A pointer sits whole in one pair of backticks: a doc, then `›` and a
 * heading, any number of times (`AGENTS.md › Workflow › Session start`). The doc is
 * its path from the repository's root, or a skill's or an agent's name.
 * Within its own doc, a pointer can leave the doc out and start at `›`
 * (`› Workflow › Issues`).
 */
const CODE_SPAN = /`([^`]*)`/g;

/** A skill's or an agent's name: lower-case words joined by hyphens. */
const SKILL_OR_AGENT_NAME = /^[a-z]+(?:-[a-z]+)+$/;

/** A doc's path, or the doc's own name in its folder (`README`). */
const DOC_PATH = /^[\w./-]+\.md$|^README$/;

/** A pointer to a whole doc: a code span that holds only a doc's path. */
const WHOLE_DOC_PATH = /^[\w./-]+\.md$/;

/** A Markdown link to a file or folder in the repository, not a web page. */
const REPOSITORY_LINK = /(?<!!)\[[^\]]*\]\((?![a-z]+:|#)([^)\s]+)\)/g;

/** How far around a stray `›` a problem quotes, in characters. */
const QUOTED_CONTEXT = 30;

/** The doc a skill's or an agent's name stands for, or null. */
const docBySkillOrAgentName = (
  byPath: ReadonlyMap<string, PointerTarget>,
  name: string,
) =>
  byPath.get(`.claude/skills/${name}/SKILL.md`) ??
  byPath.get(`.claude/agents/${name}.md`) ??
  null;

/** The path a doc's path would be from the doc's own folder, when it isn't from the root. */
const pathFromFolder = (name: string, fromPath: string) => {
  const directory = fromPath.includes('/')
    ? fromPath.slice(0, fromPath.lastIndexOf('/') + 1)
    : '';
  return name === 'README' ? `${directory}README.md` : `${directory}${name}`;
};

/**
 * Whether a step names a heading, a bold label or an ID of the doc: the
 * whole step is one, or the start of one (`› No questions` for the label
 * **No questions to the owner.**).
 */
const findsSection = (names: ReadonlySet<string>, step: string) => {
  const whole = normalized(step);
  return (
    names.has(whole) || [...names].some(name => name.startsWith(`${whole} `))
  );
};

/**
 * The IDs a doc's tables give in their first column (`| JOB-3 | …`,
 * `| *(pending)* A8 | …`), so `File › ID` finds an item kept in a table.
 */
const TABLE_ID =
  /^\s*\|\s*(?:\*\([a-z]+\)\*\s*)?\**([A-Z][A-Z0-9]*(?:-\d+)*)\**\s*\|/;
const tableIds = (markdown: string) =>
  markdown.split('\n').flatMap(line => {
    const id = line.match(TABLE_ID)?.[1];
    return id ? [id] : [];
  });

/** Whether a block's exemption lets its pointers through: the rule, and a reason. */
const isPointerExemption = (exemption: Exemption | null) => {
  if (!exemption) return false;
  const {rule, reason} = exemption;
  return rule === DOC_RULE.Pointer && reason !== '';
};

/** A `›` outside backticks, quoted with the text around it. */
const strayArrowQuote = (text: string, index: number) =>
  text
    .slice(Math.max(0, index - QUOTED_CONTEXT), index + QUOTED_CONTEXT)
    .trim();

/**
 * Every pointer in a doc that isn't whole in one pair of backticks, names a
 * doc by a path that isn't from the repository's root, starts at a heading
 * instead of a doc or `›`, or finds no heading, no bold label and no table ID
 * in the doc it names. Each step after `›` is
 * looked for in the whole doc, so
 * `.claude/rules/common/issues-and-prs.md › Version Control › Before every push` is
 * found by its section and its bold label.
 */
export const findPointerProblems = (
  path: string,
  markdown: string,
  targets: PointerTarget[],
): DocProblem[] => {
  if (!arePointersChecked(path)) return [];
  const byPath = new Map(targets.map(target => [target.path, target]));
  const sectionNames = new Map<string, ReadonlySet<string>>();
  const namesOf = ({
    path: targetPath,
    markdown: targetMarkdown,
  }: PointerTarget) => {
    let names = sectionNames.get(targetPath);
    if (!names) {
      const {headings, boldLabels} = parseDoc(targetMarkdown);
      names = new Set([
        ...headings.map(({text}) => normalized(text)),
        ...boldLabels.map(normalized),
        ...tableIds(targetMarkdown).map(normalized),
      ]);
      sectionNames.set(targetPath, names);
    }
    return names;
  };

  const self = byPath.get(path) ?? {path, markdown};
  const problems: DocProblem[] = [];
  const problemAt = (line: number, message: string) =>
    problems.push({path, line, rule: DOC_RULE.Pointer, message});

  // A table's rows are no blocks, but they hold pointers too: each row is
  // read as a block of its own.
  let inFence = false;
  const tableRows = markdown.split('\n').flatMap((line, index) => {
    if (line.trimStart().startsWith('```')) inFence = !inFence;
    return !inFence && line.trimStart().startsWith('|')
      ? [{exemption: null, text: line, startLine: index + 1}]
      : [];
  });

  for (const {exemption, text, startLine} of [
    ...parseDoc(markdown).blocks,
    ...tableRows,
  ]) {
    if (isPointerExemption(exemption)) continue;

    const outside = text.replace(CODE_SPAN, match => ' '.repeat(match.length));
    const strayIndex = outside.indexOf('›');
    if (strayIndex >= 0) {
      problemAt(
        startLine,
        `"${strayArrowQuote(text, strayIndex)}": a pointer goes whole in one pair of backticks, from its doc to its last heading.`,
      );
    }

    for (const [, link] of outside.matchAll(REPOSITORY_LINK)) {
      problemAt(
        startLine,
        `(${link}): a link to a doc or folder in the repository is a pointer, its path from the root in backticks.`,
      );
    }

    for (const [, code] of text.matchAll(CODE_SPAN)) {
      if (!code.includes('›')) {
        if (WHOLE_DOC_PATH.test(code) && !byPath.has(code)) {
          const fromFolder = byPath.get(pathFromFolder(code, path));
          problemAt(
            startLine,
            fromFolder
              ? `${code}: write the doc's path from the repository's root, ${fromFolder.path}.`
              : `${code}: no doc at ${code}.`,
          );
        }
        continue;
      }
      const [head, ...steps] = code.split('›').map(part => part.trim());
      let target: PointerTarget | null;
      if (head === '') {
        target = self;
      } else if (DOC_PATH.test(head)) {
        target = byPath.get(head) ?? null;
        if (!target) {
          const fromFolder = byPath.get(pathFromFolder(head, path));
          problemAt(
            startLine,
            fromFolder
              ? `${head} › …: write the doc's path from the repository's root, ${fromFolder.path}.`
              : `${head} › …: no doc at ${head}.`,
          );
          continue;
        }
      } else {
        target = SKILL_OR_AGENT_NAME.test(head)
          ? docBySkillOrAgentName(byPath, head)
          : null;
        if (!target) {
          problemAt(
            startLine,
            `${code}: "${head}" is no doc, skill or agent. A pointer within its own doc starts at ›: \`› ${code.trim()}\`.`,
          );
          continue;
        }
      }

      for (const step of steps) {
        if (step === '') continue;
        if (findsSection(namesOf(target), step)) continue;
        problemAt(
          startLine,
          `${code}: no heading, bold label or ID "${step}" in ${target.path}.`,
        );
        break;
      }
    }
  }
  return problems;
};

/**
 * The added and edited lines of each file in a unified diff with no context
 * (`git diff --unified=0`), 1-based, by the file's path after the change.
 */
export const parseChangedLines = (diff: string): Map<string, Set<number>> => {
  const changed = new Map<string, Set<number>>();
  let lines: Set<number> | null = null;
  for (const line of diff.split('\n')) {
    const file = line.match(/^\+\+\+ (?:b\/)?(.*)$/);
    if (file) {
      if (file[1] === '/dev/null') {
        lines = null;
        continue;
      }
      lines = changed.get(file[1]) ?? new Set();
      changed.set(file[1], lines);
      continue;
    }
    const hunk = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/);
    if (hunk && lines) {
      const start = Number(hunk[1]);
      const count = hunk[2] === undefined ? 1 : Number(hunk[2]);
      for (let offset = 0; offset < count; offset++) lines.add(start + offset);
    }
  }
  return changed;
};

/** A rule a script checks, in the rule doc: `- **PLAIN-1** (script) …` */
const SCRIPT_RULE = /^[ \t]*-\s+\*\*([A-Z]+-\d+)\*\*\s+\(script\)/gm;

/**
 * Every (script) rule of the rule doc that no script test names in its
 * title (`it('PLAIN-1: …')`), so the rule's words and the script that
 * checks them can't drift apart unseen.
 */
export const findUntestedScriptRules = (
  ruleDocPath: string,
  ruleDoc: string,
  testSources: string[],
): DocProblem[] => {
  return [...ruleDoc.matchAll(SCRIPT_RULE)].flatMap(match => {
    const [, id] = match;
    const isNamed = testSources.some(source =>
      new RegExp(`\\bit\\(\\s*['"\`]${id}:`).test(source),
    );
    if (isNamed) return [];
    return [
      {
        path: ruleDocPath,
        line: ruleDoc.slice(0, match.index).split('\n').length,
        rule: DOC_RULE.ScriptRuleTest,
        message: `${id} is a (script) rule, and no script test names it. Start the title of the test that holds it with "${id}:".`,
      },
    ];
  });
};

/** One problem as a line of output: `path:line [rule] message`. */
export const formatProblem = ({path, line, rule, message}: DocProblem) =>
  `${path}:${line} [${rule}] ${message}`;
