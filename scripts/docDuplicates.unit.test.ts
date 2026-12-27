import {describe, expect, it} from 'vitest';
import {
  LOOK_ALIKES_PER_BLOCK,
  findLookAlikes,
  isRuleDoc,
  type ComparedBlock,
} from './docDuplicates.mts';

/**
 * Rule-doc blocks as they stood on main before the doc style began: five
 * pairs that say the same thing twice, the duplicates the spike measured
 * (mars-portfolio's design/spike/doc-style-ratchet.md › 重复检测：数据), and blocks on other
 * subjects around them.
 *
 * Two of the spike's six pairs aren't held here. One is an agent's
 * description, which is front matter, not a block. The other, the mockup
 * link in AGENTS.md and design/README.md, scored 0.15 on the whole repo,
 * just at the floor; on these few blocks its words are commoner, and it
 * falls below.
 */
const BLOCKS: ComparedBlock[] = [
  {
    path: 'AGENTS.md',
    line: 93,
    text: 'A complex task — several PRs, a new kind of page or content, a new dependency, or a choice with real tradeoffs — starts with a spike in `design/spike/`, not code. Lifecycle and shape: `design/spike/README.md`.',
  },
  {
    path: 'design/spike/README.md',
    line: 5,
    text: 'Point-in-time proposals for open questions. A complex task — several PRs, a data-model change, a new tool surface, or a choice with real tradeoffs — or a design or tooling question with no owner decision yet starts here, not with code, a chat log or a premature refactor. Spikes are not living docs: once decided they are frozen, and once implemented they move to [archived/](./archived/).',
  },
  {
    path: '.claude/agents/write-spec-reviewer.md',
    line: 14,
    text: "The main session sends the spec's path, the mockup's path and its decided tab, the review log when there is one, the base to diff against, the owner's answers that aren't in the review log yet, and the questions it left open for the owner. A change with no mockup (the `change-spec` skill) sends the owner's words instead of the mockup, each message quoted with where it is: they are the source below, wherever this file says the mockup. Review the items the diff adds, edits or marks, and what the source asks for; leave the rest of the spec alone.",
  },
  {
    path: '.claude/skills/write-spec/SKILL.md',
    line: 27,
    text: "Spawn the `write-spec-reviewer` agent with its brief: the spec's path, the mockup's path and its decided tab, the review log's path, the base to diff against, the owner's answers in this session that the review log doesn't hold yet, and the questions left open for the owner.",
  },
  {
    path: '.claude/agents/implement-spec-reviewer.md',
    line: 14,
    text: "The first round's brief sends the spec's path, the IDs to review, the mockup's path when there is one, the base to diff against, the checks the main session ran (lint, typecheck, the test suites, e2e when a page changed) with their results, and the breaks it made: for each, the line it changed, the test it ran, and whether the test turned red. The IDs are the ones the change built (their *(pending)* marker dropped), removed (their *(removing)* item deleted), or, in an audit, ones already built. A change made with the `change-spec` skill has no markers: its brief names the IDs it added, edited, deleted and touched, a group each, and quotes the owner's words in place of the mockup. A touched item is one whose words the change made wrong or narrower (`design/specs/README.md` › Items and IDs): check that its test still proves its words as they stand. Review exactly those; behaviour the diff adds outside them goes under Unspecified.",
  },
  {
    path: '.claude/skills/implement-spec/SKILL.md',
    line: 45,
    text: "Spawn the `implement-spec-reviewer` agent with its brief: the spec's path, the IDs this change built and removed, the mockup's path, the base to diff against, the checks step 1 ran with their results, and the list of breaks from step 2.",
  },
  {
    path: '.claude/skills/change-spec/SKILL.md',
    line: 30,
    text: "Spawn the `write-spec-reviewer` agent with its brief: the spec's path, the owner's words in place of the mockup (each message quoted, with where it is), the review log when there is one, the base to diff against, and the questions left open for the owner. Act on its report as `write-spec` › 3. Review says.",
  },
  {
    path: 'AGENTS.md',
    line: 110,
    text: "Design: a design that isn't built yet is drawn as a self-contained HTML mockup in `design/mockup/` and reviewed by the owner until it is decided (`design/README.md` › Mockups). The `ui-design` skill walks it. After every push that changes a mockup, a cloud session links it in the PR description and gives the same raw.githack link in its reply, so the owner can open the newest round with a tap in the Claude app on a phone; it doesn't send the mockup's file into the conversation.",
  },
  {
    path: 'design/README.md',
    line: 24,
    text: "Link it in its PR's description, rendered through raw.githack (the repository is public, no sign-in): `https://raw.githack.com/Marsuu1994/mars-portfolio/<branch>/design/mockup/<file>.html`. The Mockup links check (`npm run check:mockup-links`) fails while a mockup the PR changes isn't linked, and prints the line to paste.",
  },
  {
    path: 'AGENTS.md',
    line: 126,
    text: "**Server Components by default**; add `'use client'` only when interactivity requires it, on the smallest component that needs it.",
  },
  {
    path: 'AGENTS.md',
    line: 162,
    text: "**No magic literals.** Fixed, non-user-facing literals — routes, numbers, durations, style tokens — go into an exported constant in a `constants.ts` next to the component. Copy that a test also reads (a page's heading) lives in a constant or the content file, so the test reads the same string.",
  },
  {
    path: 'test/README.md',
    line: 62,
    text: "**Assert the outcome, not how the code reaches it**: what the reader sees — text, roles, computed styles, layout measurements, the canvas's pixels — not class names or internal calls.",
  },
  {
    path: 'test/README.md',
    line: 64,
    text: "**Await every promise a test starts**: a `userEvent` action, `expect.poll` or `expect.element` that isn't awaited never runs, and the assertion after it passes whatever the code does. `npm run lint` catches one left floating.",
  },
  {
    path: 'design/README.md',
    line: 25,
    text: "Put the freshness script in its `<head>` — the `<script data-mockup-latest>` block of any current mockup, copied as is. With no mockup in the folder, take it from the last one in the history: `git show 156e82e:design/mockup/mockup-home-skeleton.html`. A branch link on raw.githack can serve a copy minutes old; the script moves the page to the newest commit's link, which never goes stale, so the description's branch link always opens the latest round. The Mockup links check fails a changed mockup without it.",
  },
  {
    path: '.claude/skills/ui-design/SKILL.md',
    line: 24,
    text: "Before drawing, find how other products solve the same problem — what the research screen needs is in `design/README.md` › Mockups. A subagent can do the reading so the pages stay out of this session; ask it for patterns rather than products, each with its source and its fit for this design, not the page contents. Start with Apple — its HIG and its own apps are the owner's reference for how a thing should feel.",
  },
  {
    path: '.claude/agents/ui-verifier.md',
    line: 28,
    text: 'Answer each check by measuring the DOM first: bounding boxes, `scrollWidth > clientWidth` for overflow, line counts from element heights, computed styles, text content. A number is better evidence than a picture.',
  },
  {
    path: 'reviews/AGENTS.md',
    line: 12,
    text: "Only the owner's reviews go here — not bot findings, not the session's own notes. A session's own replies on the PR post under the owner's account, so each ends with a Claude Code footer (`🤖 Generated by [Claude Code](https://claude.com/claude-code)` locally, `_Generated by [Claude Code](https://claude.ai/code)_` from the cloud). The Review log check skips a reply in a thread that carries either footer; a review, and the comment that opens a thread, count as the owner's whatever their footer, so a review the owner writes through Claude Code is logged too. A follow-up review written through Claude Code goes in a new thread or in the review's own body, never as a reply in an old thread, where the check would take it for a session's reply.",
  },
  {
    path: 'design/spike/README.md',
    line: 19,
    text: '**Self-contained**: the trigger (what prompted it), options with honest pros and cons, and a concrete implementation plan per option. Number the open questions so the owner can answer them one by one.',
  },
  {
    path: '.claude/skills/design-handoff/SKILL.md',
    line: 30,
    text: "**Watch.** Keep one check-in with `send_later`, about an hour out, until the build session reports done. At each one, read each child's `status_bucket` (`get_session`) and how its last turn ended (`list_events`, kinds `result`). Steer a stalled or failed child with `send_message`, or take its part over. Cancel the check-in when the build is done.",
  },
  {
    path: '.claude/context/write-spec-context.md',
    line: 15,
    text: '**The decided mockup**, `design/mockup/mockup-<area>.html`: its drawing, decisions, notes and spec outline. Strip the HTML tags with a short script instead of reading the whole file. Only the notes and the outline count, not the code (`design/README.md` › Mockups).',
  },
  {
    path: '.claude/skills/implement-spec/SKILL.md',
    line: 34,
    text: "Write the test from the item's text, before the code (`test/README.md` › Spec IDs).",
  },
];

/** Each known duplicate: the block, and the block that repeats it */
const DUPLICATES: [string, string][] = [
  ['AGENTS.md:93', 'design/spike/README.md:5'],
  [
    '.claude/agents/write-spec-reviewer.md:14',
    '.claude/skills/write-spec/SKILL.md:27',
  ],
  [
    '.claude/agents/implement-spec-reviewer.md:14',
    '.claude/skills/implement-spec/SKILL.md:45',
  ],
  [
    '.claude/agents/write-spec-reviewer.md:14',
    '.claude/skills/change-spec/SKILL.md:30',
  ],
] as [string, string][];

const keyOf = ({path, line}: ComparedBlock) => `${path}:${line}`;
const blockAt = (key: string) => BLOCKS.find(block => keyOf(block) === key)!;

describe('findLookAlikes', () => {
  it.each(DUPLICATES)(
    "lists %s and %s among each other's look-alikes",
    (first, second) => {
      const found = (from: string) =>
        findLookAlikes(BLOCKS, [blockAt(from)])[0]?.lookAlikes.map(({block}) =>
          keyOf(block),
        ) ?? [];
      expect([...found(first), ...found(second)]).toEqual(
        expect.arrayContaining([second]),
      );
    },
  );

  it('lists at most three look-alikes for a block, none from its own doc', () => {
    for (const block of BLOCKS) {
      for (const {lookAlikes} of findLookAlikes(BLOCKS, [block])) {
        expect(lookAlikes.length).toBeLessThanOrEqual(LOOK_ALIKES_PER_BLOCK);
        expect(
          lookAlikes.every(({block: other}) => other.path !== block.path),
        ).toBe(true);
      }
    }
  });

  it('lists nothing for a block unlike any other', () => {
    const lone: ComparedBlock = {
      path: 'AGENTS.md',
      line: 999,
      text: 'Quartz pelicans juggle violet umbrellas beneath tangerine glaciers while saxophones hum lullabies to sleepy volcanoes.',
    };
    expect(findLookAlikes([...BLOCKS, lone], [lone])).toEqual([]);
  });

  it('never pairs two section READMEs, which share one template', () => {
    const sentence =
      'A map of this folder, for a person or an agent finding their way: which component draws which part of the section.';
    const work = {
      path: 'src/components/site/work-section/README.md',
      line: 3,
      text: sentence,
    };
    const about = {
      path: 'src/components/site/about-section/README.md',
      line: 3,
      text: sentence,
    };
    expect(findLookAlikes([...BLOCKS, work, about], [work])).toEqual([]);
  });
});

describe('isRuleDoc', () => {
  it('reads AGENTS.md, the READMEs, .claude, the design language and the docs directly in design/, and not a page spec', () => {
    expect(isRuleDoc('AGENTS.md')).toBe(true);
    expect(isRuleDoc('test/README.md')).toBe(true);
    expect(isRuleDoc('.claude/agents/ui-verifier.md')).toBe(true);
    expect(isRuleDoc('design/design-language/themes.md')).toBe(true);
    expect(isRuleDoc('design/baseline.md')).toBe(true);
    expect(isRuleDoc('design/specs/home.md')).toBe(false);
  });
});
