// Prints, for GITHUB_OUTPUT, every app and library a change between two commits
// affects, and appends why to the job summary.
//
// An app (a folder under teams/ or users/ holding datadog-app.config.json) is
// affected when, between <base> and <head>:
// - a file in its own folder changed;
// - a file changed in a library it uses, directly or through another library;
// - a third-party package it resolves to in package-lock.json changed;
// - a file that every build reads changed: the root package.json, .npmrc or
//   tsconfig.base.json, or the root toolchain's packages in package-lock.json.
// Libraries are workspaces under libs/ and are affected by the same rules: their
// own files, a library they use, their resolved packages, or the root files.
//
// Outputs:
//   apps=<JSON>           affected apps (minus duplicate ids with the flag)
//   libs=<JSON>           affected libraries
//   targets=<JSON>        apps + libs: what the PR check builds and tests
//   duplicate_ids=<JSON>  with --skip-duplicate-ids: affected apps whose `id`
//                         another app also uses (deploying would overwrite it)
//
// Usage: node .github/scripts/affected-apps.mjs <base> <head> [--skip-duplicate-ids]
import { dirname } from 'node:path';

import { appIdsAt, duplicateIdDirs, gitFields, writeSummary } from './lib/apps.mjs';
import { closure, lockfileAt, packageChanges, workspaceName } from './lib/workspace.mjs';

const [before, head, flag] = process.argv.slice(2);
if (!before || !head) {
    console.error('Usage: node .github/scripts/affected-apps.mjs <base> <head> [--skip-duplicate-ids]');
    process.exit(2);
}
// The first push to a branch reports an all-zero `before`; diff against the
// empty tree so every app counts as changed.
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const base = /^0+$/.test(before) ? EMPTY_TREE : before;

const GLOBAL_FILES = ['package.json', '.npmrc', 'tsconfig.base.json'];
const files = gitFields('diff', '--name-only', '-z', base, head);
const inside = (dir) => files.some((file) => file.startsWith(`${dir}/`));

const baseLock = base === EMPTY_TREE ? null : lockfileAt(base);
const headLock = lockfileAt(head);

const globalFiles = files.filter((file) => GLOBAL_FILES.includes(file));
const toolchain = packageChanges(closure(baseLock, ''), closure(headLock, ''));

// Why the app or library in `dir` is affected; empty when it isn't.
const reasonsFor = (dir) => {
    const why = [];
    if (globalFiles.length > 0) {
        why.push(`root ${globalFiles.join(', ')} changed`);
    }
    if (toolchain.length > 0) {
        why.push(`root toolchain packages changed: ${toolchain.slice(0, 5).join(', ')}${toolchain.length > 5 ? ', …' : ''}`);
    }
    if (inside(dir)) {
        why.push('its files changed');
    }
    const after = closure(headLock, dir);
    for (const lib of [...after.libs].sort()) {
        if (inside(lib)) {
            why.push(`uses ${workspaceName(headLock, lib)} (${lib}), which changed`);
        }
    }
    const changes = packageChanges(closure(baseLock, dir), after);
    if (baseLock && changes.length > 0) {
        why.push(`resolved packages changed: ${changes.slice(0, 5).join(', ')}${changes.length > 5 ? ', …' : ''}`);
    }
    return why;
};

const reasons = new Map();
for (const app of [...appIdsAt(head).keys()].map(dirname).sort()) {
    const why = reasonsFor(app);
    if (why.length > 0) {
        reasons.set(app, why);
    }
}

const libReasons = new Map();
for (const lib of Object.entries(headLock?.packages ?? {})
    .filter(([key, entry]) => /^libs\/(teams|users)\/[^/]+\/[^/]+$/.test(key) && !entry.link)
    .map(([key]) => key)
    .sort()) {
    const why = reasonsFor(lib);
    if (why.length > 0) {
        libReasons.set(lib, why);
    }
}
const libs = [...libReasons.keys()];

const duplicates = flag === '--skip-duplicate-ids' ? duplicateIdDirs(head) : new Set();
const affected = [...reasons.keys()].sort();
const deployable = affected.filter((app) => !duplicates.has(app));

process.stdout.write(`apps=${JSON.stringify(deployable)}\n`);
process.stdout.write(`libs=${JSON.stringify(libs)}\n`);
process.stdout.write(`targets=${JSON.stringify([...deployable, ...libs])}\n`);
process.stdout.write(`duplicate_ids=${JSON.stringify(affected.filter((app) => duplicates.has(app)))}\n`);

const lines = affected.map((app) => `- \`${app}\`${duplicates.has(app) ? ' (skipped: duplicate id)' : ''}: ${reasons.get(app).join('; ')}`);
const summary = [
    `### Affected apps (${affected.length})`,
    '',
    ...(lines.length > 0 ? lines : ['None.']),
    '',
    `### Affected libraries (${libs.length})`,
    '',
    ...(libs.length > 0 ? libs.map((lib) => `- \`${lib}\` (${workspaceName(headLock, lib)}): ${libReasons.get(lib).join('; ')}`) : ['None.']),
].join('\n');
writeSummary(summary);
console.error(summary);
