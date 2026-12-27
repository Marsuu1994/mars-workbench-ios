---
paths:
  - "design/specs/**"
---

# Specs

One spec per page. A section of a page that has content of its own gets a spec of its own, such as a home page's product section. The page's spec points to it instead of holding its items.

A spec says what the page, or the section, shows and what a reader can do on it, item by item, so a test can hold each item. Its reader has no technical background: it states product behaviour only.

## A part several sections share

A part that several sections show the same way gets one spec of its own in `design/specs/common/`, named for the part as a reader would call it. An example is the display box that a product section and a Work section both use.

- The common spec holds what the part is wherever it shows: its parts, how it looks, what pressing it does. A section's spec says only what that section puts in it, how many, how they are laid out, and what it adds on top, such as the product section's carousel.
- The section's spec names the part in its Context and points to the common spec there. An item that needs one of the part's facts points to its ID, as `.claude/rules/common/doc-style.md › HOME-3` says, instead of saying it again.
- A part gets a common spec once a second section shows it. Until then its items stay in the one section's spec.
- A test of the part names the common spec on its first line (`// Spec: design/specs/common/display-box.md`). A test file that holds items of both names both specs, a line each, and names every item by its full ID (`.claude/rules/common/tests.md › Spec IDs`). `npm run check:spec -- --list common/display-box` lists its items.

## Where the rules live

This file is the one home of the rules for writing a spec in any project. What only this project's specs follow is in `.claude/rules/project/specs.md`. The `write-spec` skill and the `write-spec-reviewer` agent point here rather than restate them (`.claude/rules/common/doc-style.md › HOME-1`); how a test holds an item is `.claude/rules/common/tests.md`'s.

## Spec v2

**A spec holds only what shows and what a reader can do on its own page, section or shared part.** An action done on another page goes in that page's spec, even when its result shows here, and this spec points to it.

Sections, in order:

- **Context**: the page's structure, as a list with one sentence per area (`Header: …`, `Rail: …`, `Body - sections:` with a sub-list for its parts). Context gives each term the spec uses its meaning, and states no behaviour: behaviour lives in the items. What each part points to:
  - a part not built yet: a link to its issue;
  - a built part: its doc;
  - a section with a spec of its own: that spec.
- **States**: the page's states, and what the screen shows in each.
- **One section per area of the screen**, named as Context names it. It says what the area shows: its parts and what each one marks. Every number says what it counts, every list its order.
- **Actions**: a table of `ID · Action · Where & how · Result`. Where & how is a verb and a place: "click a section link in the header".
- **Rules**: the limits on the actions.
- **Journeys**: how the page is used day to day, as a chain of action IDs, on the usual path only, where nothing goes wrong.
  - A journey runs the same steps on the same data at both widths. The desktop journey is written out in full. The mobile one sits right after it, pointing to it and naming only the steps that differ (a phone has no rail). Journeys sit by what they do, never grouped by width.
  - A journey's title names its width after a dash, `Reading the page - desktop`, never in brackets, which are kept for the markers. A path only one width has is a journey of its own marked `- desktop-only` (or `- mobile-only`), with no pair.
  - A design that changes how the page looks updates the journeys it touches, with data that shows the change. A new journey is only for a new path or a new state the user reaches, such as an empty list.

### Items and IDs

- Every item starts with an ID: `<AREA>-n` (`RL-4`, `SEC-9`), `A` for actions, `R` for rules, `J` for journeys.
  - A new ID is one more than the highest its area has in the doc (`SEC-12` → `SEC-13`), whether the item is new or replaces a changed one.
  - Once a doc is on main, its IDs are never renumbered. In a PR that hasn't merged, they can be, as long as that PR renames its tests and the review log's outcomes with them.
  - When the highest ID of an area is deleted, the next new item takes its number again. An ID names one item in the spec as it stands, so an older PR or review that names it meant the item of its day.
- **Sub-IDs**: each bullet of an item has an ID of its own, a sub-ID: the item's ID, a dash and a number (`ROLE-1-2`, `J1-3`). A sub-ID follows every rule here for IDs, and the item's ID still names its own sentence. Sub-IDs go one level only: a bullet under a bullet has no ID, so `ROLE-1-1-1` is never written.
- Items sit where a reader looks for them, not in ID order: the IDs only name items. A new item sits beside the one it replaces or the ones it belongs with. An area with many items on one subject gives them a `###` heading of their own.
- One ID is one thing a test's title can state in a sentence. A card's parts are one item, not one per field. Two statements are two items, even about the same thing: the page following the system is one, the page keeping a picked theme another.
- A fact is stated once, in the item it belongs to. Another item that needs it points to that item's ID instead of saying it again.
- An item that covers more than one case, such as each width, each theme or each state, gives every case a bullet of its own.
- Every item is held by at least one test that names its ID in its title (`.claude/rules/common/tests.md › Spec IDs`).
- An item's marker says where it stands, and sits before its ID, so it is the first thing a reader sees: `- *(pending)* **SEC-13** …`, `| *(pending)* A8 | …`. `check:spec` reads a marker nowhere else. The markers matter most while the spec is merged and its implementation PR isn't yet:
  - no marker: built, and held by a test.
  - *(pending)*: designed but not built. No test may name it yet. The implementation PR drops the marker and writes its test.
  - *(removing)*: built and still held by its test, but the design drops it. The implementation PR deletes the item, and `check:spec` then fails until its test is deleted too.
  - *(bug)*: built but wrong, held by an `it.fails`.
- An implementation PR is done when the items its design marked *(pending)* or *(removing)* have no marker left and `check:spec` passes.
- A change to an item that's already built is made one of two ways:
  - When the spec and the code change in the same PR, edit the item and its test together.
  - When the spec is merged first, mark the old item *(removing)*, say "replaced by" and the new ID, and give the new behaviour a new ID marked *(pending)*.
  - The new behaviour gets a new ID, so the implementation PR can't pass `check:spec` without deleting the old test and writing the new one. An old ID marked as changing wouldn't force that.
- When a change makes a built item wrong or narrower, the change edits that item too, even though nobody asked for it. For example, an item says a motion never stops, and the change pauses the motion.
- A section kept as it stands until a redesign is marked `> As is.` and has no IDs.

### Content

The words and facts a part shows live in the mockup until the design is built, and in the project's content files after (`.claude/rules/project/specs.md › Content files`). So a copy edit changes no spec.

- **Name the part, never quote it**: an item never writes out the site's copy or a content fact. That means names, roles, years, taglines, titles, descriptions, and counts that come from the content. The item names the part instead: "the case's name", "the employer label's years".
- **Fixed UI words stay**: an item may quote words that don't change when the content does. They are of two kinds:
  - a page's or a section's title, and its link in the header or the navigation;
  - the words a component holds for its own control or banner, such as **View more** and **Coming soon**.
- **Tests read the words from the content file**: `.claude/rules/common/tests.md › Copy`.
- **The `write-spec-reviewer` agent catches quoted content** that no check does.

Bad: "**SEC-2-1** **Mars Portfolio**". Good: "**SEC-9** Each box's seal strip shows only its case's name."

### Writing items from a design

A design's items come from its decided mockup (what counts as decided: `.claude/rules/common/mockups.md`) and from what the owner said on its PR.

- **Covers the design**: everything the decided mockup shows is in the spec, in the section it belongs to (`› Spec v2`):
  - each state: States;
  - what an area shows: that area's section;
  - each thing the reader can do: Actions;
  - each limit: Rules;
  - a new daily path or a new state the user reaches: Journeys (`› Spec v2 › Journeys`).
- **Decidable, at the reader's level**: an item says what a reader sees: what shows, in what order, how many, and what's missing. Anyone looking at the page can tell whether it's right.
  - Put in the numbers a reader notices, like how long a firework lasts or how many are on screen. Leave out the numbers they can't notice, like a threshold. Those live in the code.
  - Bad: "The current section is the last one whose start has passed a line 45% of the way down the window."
  - Good: "A section becomes the current one when it reaches the upper half of the window; at the bottom of the page, the last section is current."
- **Each layout**: when desktop and mobile differ, the item gives each one a bullet saying what it does.
- **Motion**: a motion goes into an item only as far as a test can hold it. The item names the motion by the component that plays it (the seal's stamp) and states:
  - what sets it off, and which element it plays on;
  - how long it lasts, in seconds, where a reader notices it (the stamp's 0.4 seconds);
  - that once it has ended the layout is the same as at rest;
  - that nothing plays when the system asks for reduced motion.

  The motion of a displayed object follows `› Displayed objects` instead.
- **Only what was decided**: what neither the decided mockup nor the owner's words decide is a question for the owner, not an item. The mockup's options that weren't picked and its research decide nothing. Its Before only draws the page as it is today. An item that needs the owner's answer waits for it.
- **Ordinary use first**: the items cover what a reader does in ordinary use.
  - A case that only rare use reaches gets no item, no code and no test on the session's own judgment, however easy it is to state. The session raises it to the owner with a recommendation, and the owner decides whether it is addressed at all.
  - When the owner has handed the open questions to the session, the session decides. It lists each such decision in the PR's description for the owner to look over.
  - Once the owner has decided that a case isn't addressed, the item it belongs to says so in a sentence that opens with `Left open on purpose`. No later session or reviewer then raises it again.
  - Bad: an item for a rare case, such as a second section link clicked while the page still scrolls to the first, written because a reviewer asked for it.
  - Good: the question in the report to the owner, with what the session would do and why. Once the owner says the case isn't worth addressing, the item names it as left open on purpose.
- **Only what the design changes**: built items the design doesn't touch stay as they are. A built item that is simply wrong is a fix of its own, not part of the design's change.

### Displayed objects

A displayed object is something the page shows for the reader to look at rather than read or use. Which ones this project has: `.claude/rules/project/specs.md › This project's displayed objects`.

A displayed object's items state only:

- **Its behaviour**:
  - when it plays, pauses and goes on: in the window, out of it, and while the reader is in another window or app;
  - that it plays over and over, and how long one time round lasts, where a reader notices it;
  - what it does when the system asks for reduced motion;
  - that changing the theme doesn't stop it or start it over;
  - what it does when the reader acts on it, such as a click that does nothing;
  - which objects in a section move and which stay still;
  - for a motion that sets things off across the page: where they go off and where never, how many show at once, and how long each lasts.
- **Its performance**, where the owner decides it: how smoothly it moves, as a reader would notice it (60 frames a second), held by a check CI can run steadily (`.claude/rules/project/tests.md › Displayed objects`).

What a displayed object shows gets no item and no test:

- its parts and where they sit within it;
- its colours, its words and its pixels;
- each step or frame of its motion;
- for a motion that sets things off, each one's shape, colour and size.

The owner checks those by eye on the preview. A section's spec still says where the object sits in the section and how big it is, as it does for any other part.

### What a spec doesn't say

- **Which test holds an item**: the test's title does, and `npm run check:spec -- --list <page>` lists them. Which layer tests it: `.claude/rules/common/tests.md › Which layer`.
- **Content**: the mockup before the design is built, the content files after (`› Content`).
- **Pixels, colours, positions**: the mockup before the design is built, the built UI after.
- **How a motion looks**: its curve and how far things move are in `.claude/rules/project/design.md › Motion` and the code.
- **What a displayed object shows**: its parts, words, colours and frames are for the owner's eye on the preview (`› Displayed objects`).
- **Behaviour only the mockup's Context tab or code has**: it isn't part of the design (`.claude/rules/common/mockups.md`). Ask the owner instead.
- **Anything a reader can't see on the page**: elements and their attributes, the names given to them, how a value is computed, thresholds and tuning values. These live in the code and the component's constants. A spec states the page's behaviour at the level a reader with no coding background can follow.
- **Conventions every page follows**: the widths a page is built and tested at, the themes, the rules for motion: `.claude/rules/common/design.md` and `.claude/rules/project/design.md`. A spec applies them without restating them.
- **Decisions and their reasons**: the spike.
