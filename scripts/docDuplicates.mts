/**
 * Near-duplicate blocks across the rule docs, by TF-IDF cosine: for each
 * block a change touches, the blocks in other docs that read most like it.
 * It only reports, for the `doc-reviewer` agent to judge
 * (`.claude/rules/common/doc-style.md › HOME-1`). On the repo's docs, this ranking put
 * five of six known duplicates first and the sixth second, where no single
 * score threshold could tell them from noise
 * (mars-portfolio's `design/spike/doc-style-ratchet.md › 重复检测：数据`).
 */

/** How many look-alikes to list for each changed block */
export const LOOK_ALIKES_PER_BLOCK = 3;

/** The lowest cosine worth listing: the weakest known duplicate scored 0.15 */
export const MIN_SIMILARITY = 0.15;

/** A block shorter than this is too short to compare: a heading-like line */
export const MIN_BLOCK_WORDS = 12;

/** The rule docs, where a rule has one home and a copy is a fault */
const RULE_DOCS = [
  /^AGENTS\.md$/,
  /(^|\/)README\.md$/,
  /^\.claude\//,
  /^design\/design-language\//,
  /^design\/[^/]+\.md$/,
];

/** Docs built from one template, whose likeness to each other is by design */
const TEMPLATE_GROUPS = [/(^|\/)[a-z-]+-section\/README\.md$/];

export const isRuleDoc = (path: string) =>
  RULE_DOCS.some(pattern => pattern.test(path));

const STOP_WORDS = new Set(
  (
    'a an the and or of to in on at by for with from as is are be it its this that ' +
    'these those each every when what which who where how not no but if then than ' +
    'so do does any all one into only own their there them they we you your our may ' +
    'can will would should must has have had was were been being also such out up ' +
    'about over under more most other same'
  ).split(' '),
);

/** A block's words for comparing: lower case, no stop words, a crude stem. */
const terms = (text: string) =>
  text
    .toLowerCase()
    .replace(/`[^`]*`/g, code => code.replace(/\s+/g, '_'))
    .replace(/[^a-z0-9_*' -]+/g, ' ')
    .split(/\s+/)
    .filter(word => word !== '' && !STOP_WORDS.has(word))
    .map(word => word.replace(/(ing|edly|ed|es|s|ly)$/, ''));

export interface ComparedBlock {
  path: string;
  line: number;
  text: string;
}

export interface LookAlike {
  block: ComparedBlock;
  similarity: number;
}

/** A unit vector of TF-IDF weights over each block's words and word pairs */
const vectorsOf = (blocks: ComparedBlock[]) => {
  const counts = blocks.map(({text}) => {
    const words = terms(text);
    const count = new Map<string, number>();
    const add = (term: string) => count.set(term, (count.get(term) ?? 0) + 1);
    words.forEach(add);
    words.slice(1).forEach((word, index) => add(`${words[index]} ${word}`));
    return count;
  });
  const documentFrequency = new Map<string, number>();
  for (const count of counts) {
    for (const term of count.keys()) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }
  return counts.map(count => {
    const vector = new Map<string, number>();
    let norm = 0;
    for (const [term, termCount] of count) {
      const weight =
        (1 + Math.log(termCount)) *
        Math.log(blocks.length / documentFrequency.get(term)!);
      vector.set(term, weight);
      norm += weight * weight;
    }
    const length = Math.sqrt(norm) || 1;
    for (const [term, weight] of vector) vector.set(term, weight / length);
    return vector;
  });
};

const cosine = (left: Map<string, number>, right: Map<string, number>) => {
  let sum = 0;
  for (const [term, weight] of left) sum += weight * (right.get(term) ?? 0);
  return sum;
};

const sameTemplate = (left: string, right: string) =>
  TEMPLATE_GROUPS.some(pattern => pattern.test(left) && pattern.test(right));

/**
 * For each changed block, the blocks in other docs most like it: at most
 * three, each at least 0.15 alike, none from a doc built on the same
 * template. `corpus` is every rule doc's blocks; `changed` the ones a change
 * touches, each also in the corpus.
 */
export const findLookAlikes = (
  corpus: ComparedBlock[],
  changed: ComparedBlock[],
): {block: ComparedBlock; lookAlikes: LookAlike[]}[] => {
  const blocks = corpus.filter(
    ({text}) => terms(text).length >= MIN_BLOCK_WORDS,
  );
  const vectors = vectorsOf(blocks);
  const indexOf = ({path: targetPath, line: targetLine}: ComparedBlock) =>
    blocks.findIndex(
      ({path, line}) => path === targetPath && line === targetLine,
    );

  return changed.flatMap(block => {
    const index = indexOf(block);
    if (index === -1) return [];
    const lookAlikes = blocks
      .map((other, otherIndex) => ({
        block: other,
        similarity: cosine(vectors[index], vectors[otherIndex]),
      }))
      .filter(
        ({block: other, similarity}) =>
          other.path !== block.path &&
          !sameTemplate(other.path, block.path) &&
          similarity >= MIN_SIMILARITY,
      )
      .sort((left, right) => right.similarity - left.similarity)
      .slice(0, LOOK_ALIKES_PER_BLOCK);
    return lookAlikes.length > 0 ? [{block, lookAlikes}] : [];
  });
};
