// Fails when an existing app folder changes its `id`, or when two apps share
// one. Either would make a deploy create a new app or overwrite another app.
// Moving a folder keeps working as long as the `id` stays the same.
import { execFileSync } from 'node:child_process';

import { writeSummary } from './lib/apps.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const [baseRef] = process.argv.slice(2);

const configs = (ref) =>
    git('ls-tree', '-r', '--name-only', ref, '--', 'teams', 'users')
        .split('\n')
        .filter((file) => file.endsWith('/datadog-app.config.json'));
const idAt = (ref, file) => JSON.parse(git('show', `${ref}:${file}`)).id;

const baseIds = new Map(configs(baseRef).map((file) => [file, idAt(baseRef, file)]));
const seen = new Map();
const errors = [];
for (const file of configs('HEAD')) {
    const id = idAt('HEAD', file);
    if (baseIds.has(file) && baseIds.get(file) !== id) {
        errors.push({ file, message: `id changed from ${baseIds.get(file)} to ${id}` });
    }
    if (seen.has(id)) {
        errors.push({ file, message: `id ${id} is already used by ${seen.get(id)}` });
    }
    seen.set(id, file);
}

if (errors.length > 0) {
    for (const { file, message } of errors) {
        console.error(`::error file=${file}::${message}`);
    }
    writeSummary(
        `### App ids\n\nA changed or duplicated \`id\` makes the next deploy create a new app or overwrite another one. Restore the original \`id\`.\n\n${errors.map(({ file, message }) => `- \`${file}\`: ${message}`).join('\n')}`,
    );
    process.exit(1);
}
console.log('App ids unchanged and unique.');
