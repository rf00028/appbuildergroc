// Prints, for GITHUB_OUTPUT, the CODEOWNERS of every app a PR affects but
// doesn't change itself, so a library change notifies the owners of the apps
// it redeploys. GitHub already requests owners of the files a PR changes.
// These are review requests only: nothing requires their approval.
//
// Outputs: users=<JSON logins>, teams=<JSON team slugs>; the job summary lists
// which app brought in each owner. GITHUB_TOKEN can't request team reviewers,
// so teams are requested only when CAN_REQUEST_TEAMS=true (the workflow sets
// it when the DATADOG_APPS_REVIEWERS_TOKEN secret exists); otherwise teams
// are left out of the output and listed in the summary as skipped.
//
// Usage: node .github/scripts/request-reviewers.mjs <base> <head> <pr-author>
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';

import { appIdsAt, gitFields, writeSummary } from './lib/apps.mjs';
import { ownersOf, parseCodeowners } from './lib/codeowners.mjs';
import { closure, lockfileAt, workspaceName } from './lib/workspace.mjs';

const [base, head, author] = process.argv.slice(2);
if (!base || !head || !author) {
    console.error('Usage: node .github/scripts/request-reviewers.mjs <base> <head> <pr-author>');
    process.exit(2);
}

const files = gitFields('diff', '--name-only', '-z', base, head);
const inside = (dir) => files.some((file) => file.startsWith(`${dir}/`));
const lockfile = lockfileAt(head);
let rules = [];
try {
    rules = parseCodeowners(execFileSync('git', ['show', `${head}:.github/CODEOWNERS`], { encoding: 'utf8' }));
} catch {
    // No CODEOWNERS: nobody to request.
}

// owner → apps whose owner it is, for apps affected only through a library.
const requested = new Map();
for (const app of [...appIdsAt(head).keys()].map(dirname).sort()) {
    if (inside(app)) {
        continue; // GitHub requests this app's owners itself.
    }
    const libs = [...closure(lockfile, app).libs].filter(inside);
    if (libs.length === 0) {
        continue;
    }
    for (const owner of ownersOf(rules, `${app}/package.json`)) {
        const login = owner.replace(/^@/, '');
        if (login.toLowerCase() === author.toLowerCase()) {
            continue; // GitHub rejects a review request to the PR's author.
        }
        requested.set(login, [
            ...(requested.get(login) ?? []),
            `${app} (uses ${libs.map((lib) => workspaceName(lockfile, lib)).join(', ')})`,
        ]);
    }
}

const canRequestTeams = process.env.CAN_REQUEST_TEAMS === 'true';
const logins = [...requested.keys()];
const isTeam = (login) => login.includes('/');
process.stdout.write(`users=${JSON.stringify(logins.filter((login) => !isTeam(login)))}\n`);
process.stdout.write(
    `teams=${JSON.stringify(canRequestTeams ? logins.filter(isTeam).map((team) => team.split('/')[1]) : [])}\n`,
);
const skippedTeams = canRequestTeams ? [] : logins.filter(isTeam);

const summary =
    logins.length === 0
        ? '### Optional reviewers\n\nNo other app owners to notify.'
        : `### Optional reviewers\n\nThis PR changes libraries that other apps use. Their owners are requested as optional reviewers; no approval is required.\n\n${[...requested].map(([login, apps]) => `- @${login}${skippedTeams.includes(login) ? ' (team, not requested)' : ''}: ${apps.join('; ')}`).join('\n')}${
              skippedTeams.length === 0
                  ? ''
                  : '\n\nTeams were not requested because GITHUB_TOKEN cannot request team reviewers. To enable it, add a `DATADOG_APPS_REVIEWERS_TOKEN` repository secret (a GitHub App token or fine-grained token with pull requests: write and organization members: read).'
          }`;
writeSummary(summary);
console.error(summary);
