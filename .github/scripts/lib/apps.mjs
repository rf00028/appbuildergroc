// Shared app discovery: an app is the nearest directory under teams/ or users/
// that holds a datadog-app.config.json.
//
// Every git call that lists paths uses -z (NUL-delimited, unquoted). Without
// it git quotes non-ASCII paths ("users/caf\303\251/…"), and those paths
// silently drop out of every check and deploy.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const APP_CONFIG = 'datadog-app.config.json';
const APP_ROOTS = /^(teams|users)\//;

/** Runs git with -z output and returns the NUL-separated fields. */
export const gitFields = (...args) =>
    execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 << 20 })
        .split('\0')
        .filter(Boolean);

/**
 * `git diff --name-status -M` between two commits as `[status, path]` or, for
 * renames and copies, `[status, oldPath, newPath]`.
 */
export const diffNameStatus = (base, head, ...paths) => {
    const fields = gitFields('diff', '--name-status', '-z', '-M', base, head, '--', ...paths);
    const changes = [];
    for (let i = 0; i < fields.length; ) {
        const status = fields[i];
        const count = /^[RC]/.test(status) ? 2 : 1;
        changes.push([status, ...fields.slice(i + 1, i + 1 + count)]);
        i += 1 + count;
    }
    return changes;
};

/** App folders containing any file changed between two commits. */
export const changedAppDirs = (base, head) => {
    const files = gitFields('diff', '--name-only', '-z', base, head).filter((file) =>
        APP_ROOTS.test(file),
    );

    const apps = new Set();
    for (const file of files) {
        for (let dir = dirname(file); dir !== '.'; dir = dirname(dir)) {
            if (existsSync(join(dir, APP_CONFIG))) {
                apps.add(dir);
                break;
            }
        }
    }
    return [...apps].sort();
};

/**
 * Map of `datadog-app.config.json` path → app `id` at a git ref, read from git
 * objects (not the working tree) in one `git cat-file --batch` call, so it
 * stays fast with thousands of apps and works on refs that aren't checked out.
 */
export const appIdsAt = (ref) => {
    // `ls-tree -z` entries are "<mode> blob <oid>\t<path>"; cat-file reads the
    // oids, which are safe on its newline-delimited input whatever the path.
    const configs = gitFields('ls-tree', '-r', '-z', ref, '--', 'teams', 'users')
        .map((entry) => {
            const tab = entry.indexOf('\t');
            return { oid: entry.slice(0, tab).split(' ')[2], file: entry.slice(tab + 1) };
        })
        .filter(({ file }) => file.endsWith(`/${APP_CONFIG}`));
    const output = execFileSync('git', ['cat-file', '--batch'], {
        input: configs.map(({ oid }) => `${oid}\n`).join(''),
        maxBuffer: 256 << 20,
    });
    const ids = new Map();
    let offset = 0;
    for (const { file } of configs) {
        const headerEnd = output.indexOf(0x0a, offset);
        const size = Number(output.toString('utf8', offset, headerEnd).split(' ')[2]);
        const body = output.toString('utf8', headerEnd + 1, headerEnd + 1 + size);
        offset = headerEnd + 1 + size + 1;
        try {
            ids.set(file, JSON.parse(body).id);
        } catch {
            ids.set(file, undefined); // Invalid JSON: not this check's concern.
        }
    }
    return ids;
};

/** App folders at `ref` whose `id` is also used by another app folder. */
export const duplicateIdDirs = (ref) => {
    const dirsById = new Map();
    for (const [file, id] of appIdsAt(ref)) {
        if (id !== undefined) {
            dirsById.set(id, [...(dirsById.get(id) ?? []), dirname(file)]);
        }
    }
    return new Set([...dirsById.values()].filter((dirs) => dirs.length > 1).flat());
};

/** Appends markdown to the GitHub job summary when running in Actions. */
export const writeSummary = (markdown) => {
    if (process.env.GITHUB_STEP_SUMMARY) {
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
    }
};
