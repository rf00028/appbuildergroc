// Reads the root package-lock.json (a git ref's copy or the working tree's) and
// answers, for each workspace: which libraries and which third-party packages
// does it build from? Uses only the lockfile, so it runs without installing
// anything and works on refs that aren't checked out.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

/** Parsed package-lock.json at a git ref (`null` when it has none). */
export const lockfileAt = (ref) => {
    try {
        return JSON.parse(
            execFileSync('git', ['show', `${ref}:package-lock.json`], {
                encoding: 'utf8',
                maxBuffer: 256 << 20,
                stdio: ['ignore', 'pipe', 'ignore'],
            }),
        );
    } catch {
        return null;
    }
};

/** Parsed package-lock.json in the working tree. */
export const workingLockfile = () =>
    existsSync('package-lock.json') ? JSON.parse(readFileSync('package-lock.json', 'utf8')) : null;

const RUNTIME_FIELDS = ['dependencies', 'optionalDependencies', 'peerDependencies'];
const parent = (dir) => (dir.includes('/') ? dir.slice(0, dir.lastIndexOf('/')) : '');

/**
 * Node's lookup over lockfile paths: `<dir>/node_modules/<name>`, then each
 * parent directory's `node_modules`, up to the root.
 */
const resolve = (packages, from, name) => {
    for (let dir = from; ; dir = parent(dir)) {
        const key = dir ? `${dir}/node_modules/${name}` : `node_modules/${name}`;
        if (packages[key]) {
            return key;
        }
        if (!dir) {
            return null;
        }
    }
};

/**
 * Everything the workspace at `dir` ('' for the root) builds from, following
 * runtime dependencies transitively (plus the workspace's own
 * devDependencies):
 * - `libs`: workspace folders it links to, such as `libs/teams/x/lib`;
 * - `packages`: lockfile key → `version|integrity` of each third-party package.
 */
export const closure = (lockfile, dir) => {
    const packages = lockfile?.packages ?? {};
    const libs = new Set();
    const external = new Map();
    const seen = new Set();
    const visit = (key, fields) => {
        if (seen.has(key) || !packages[key]) {
            return;
        }
        seen.add(key);
        for (const field of fields) {
            for (const name of Object.keys(packages[key][field] ?? {})) {
                const found = resolve(packages, key, name);
                if (!found) {
                    continue; // An optional or peer dependency npm didn't install.
                }
                const node = packages[found];
                if (node.link) {
                    libs.add(node.resolved);
                    visit(node.resolved, RUNTIME_FIELDS);
                } else {
                    external.set(found, `${node.version}|${node.integrity ?? node.resolved ?? ''}`);
                    visit(found, RUNTIME_FIELDS);
                }
            }
        }
    };
    visit(dir, [...RUNTIME_FIELDS, 'devDependencies']);
    return { libs, packages: external };
};

/** Third-party packages added, removed or changed between two closures. */
export const packageChanges = (before, after) => {
    const changes = [];
    for (const [key, value] of after.packages) {
        if (!before.packages.has(key)) {
            changes.push(`+${key.replace(/^.*node_modules\//, '')}@${value.split('|')[0]}`);
        } else if (before.packages.get(key) !== value) {
            changes.push(
                `${key.replace(/^.*node_modules\//, '')} ${before.packages.get(key).split('|')[0]} → ${value.split('|')[0]}`,
            );
        }
    }
    for (const [key, value] of before.packages) {
        if (!after.packages.has(key)) {
            changes.push(`-${key.replace(/^.*node_modules\//, '')}@${value.split('|')[0]}`);
        }
    }
    return changes.sort();
};

/** Package name of the workspace folder `dir`, read from the lockfile. */
export const workspaceName = (lockfile, dir) => lockfile?.packages?.[dir]?.name ?? dir;
