/**
 * Mockup links — run by the Mockup links workflow whenever a pull request is
 * opened, pushed to or has its description edited
 * (`.claude/rules/common/mockups.md`).
 *
 * Every mockup a pull request adds or changes under design/mockup/ must be
 * linked from its description, rendered through raw.githack on the PR's
 * branch, so the owner opens it from the PR without a checkout. A missing
 * link fails the check and prints the line to paste. Each must also carry the
 * freshness script (`<script data-mockup-latest>`), which moves that branch
 * link to the newest commit's, so a cached copy never shows an old round.
 * The workflow checks out the PR's head, so the files are read from disk.
 *
 * Locally: GITHUB_REPOSITORY=owner/repo PR_NUMBER=100 node scripts/check-mockup-links.mjs
 */
import {readFileSync} from 'node:fs';
import {fetchAll, fetchJson, findPullNumber, repository} from './githubApi.mjs';

const MOCKUP_FILE = /^design\/mockup\/[^/]+\.html$/;
const RENDERER = 'https://raw.githack.com';
const FRESHNESS_SCRIPT = '<script data-mockup-latest>';

const pullNumber = await findPullNumber();
if (!pullNumber) {
  console.log('No open pull request for this run; nothing to check.');
  process.exit(0);
}

const pull = await fetchJson(`/repos/${repository}/pulls/${pullNumber}`);
const files = await fetchAll(`/repos/${repository}/pulls/${pullNumber}/files`);
const mockups = files
  .filter(file => file.status !== 'removed' && MOCKUP_FILE.test(file.filename))
  .map(file => file.filename);

const linkFor = path => `${RENDERER}/${repository}/${pull.head.ref}/${path}`;
const description = pull.body ?? '';
const unlinked = mockups.filter(path => !description.includes(linkFor(path)));
const stale = mockups.filter(
  path => !readFileSync(path, 'utf8').includes(FRESHNESS_SCRIPT),
);

for (const path of stale) {
  console.log(
    `::error file=${path}::No freshness script. Copy the ${FRESHNESS_SCRIPT} block of any current mockup into its <head> (\`.claude/rules/common/mockups.md\`).`,
  );
}

if (unlinked.length > 0) {
  for (const path of unlinked) {
    console.log(
      `::error file=${path}::Not linked from the PR description. Add: ${linkFor(path)}`,
    );
  }
  console.error(
    `PR #${pullNumber}: ${unlinked.length} of ${mockups.length} mockups are not linked from the description (\`.claude/rules/common/mockups.md\`).`,
  );
  process.exit(1);
}
if (stale.length > 0) {
  console.error(
    `PR #${pullNumber}: ${stale.length} of ${mockups.length} mockups lack the freshness script (\`.claude/rules/common/mockups.md\`).`,
  );
  process.exit(1);
}
console.log(
  `PR #${pullNumber}: all ${mockups.length} mockups linked, each with the freshness script.`,
);
