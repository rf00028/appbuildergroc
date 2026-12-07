// Required checks that protect other people's apps. The protected-checks
// workflow runs main's copy of this script and reads the PR's commits only as
// git data, so a PR can't change what is checked.
//
// - app-ids:     a new or changed app config doesn't reuse another app's `id`
//                (its deploy would overwrite that app);
// - lib-imports: every `@appbuildergroc/*` import is declared in the importing
//                workspace's package.json, and no file imports another app's
//                or library's files by relative path. Either would hide the
//                use from the dependency graph, so changing that library
//                wouldn't build, test or redeploy the app that uses it.
//
// Usage: node .github/scripts/protected-checks.mjs <app-ids|lib-imports> <base-ref> <head-ref>
import { execFileSync } from 'node:child_process';
import { dirname, posix } from 'node:path';

import { appIdsAt, gitFields, writeSummary } from './lib/apps.mjs';

const [check, baseRef, headRef] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 << 20 });

// One import, require or dynamic import specifier per match.
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;
const SOURCES = ['teams', 'users', 'libs'].flatMap((root) =>
    ['ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs', 'mts', 'cts'].map((ext) => `:(glob)${root}/**/*.${ext}`),
);

const CHECKS = {
    'app-ids': {
        title: 'Duplicate app ids',
        run: (mergeBase) => {
            const baseIds = appIdsAt(mergeBase);
            const filesById = new Map();
            for (const [file, id] of appIdsAt(headRef)) {
                if (id !== undefined) {
                    filesById.set(id, [...(filesById.get(id) ?? []), file]);
                }
            }
            // Only flag configs this PR added or changed, so a duplicate that is
            // already on main doesn't block unrelated PRs.
            return [...filesById].flatMap(([id, files]) =>
                files.length < 2
                    ? []
                    : files
                          .filter((file) => baseIds.get(file) !== id)
                          .map((file) => ({
                              file,
                              message: `id ${id} is already used by ${files.filter((other) => other !== file).join(', ')}. Its deploy would overwrite that app. Use a new id.`,
                          })),
            );
        },
    },
    'lib-imports': {
        title: 'Library imports',
        run: () => {
            const manifests = new Map(
                gitFields('ls-tree', '-r', '-z', '--name-only', headRef, '--', 'teams', 'users', 'libs')
                    // Workspace members only: a fixture's package.json inside
                    // a library doesn't make it a separate workspace.
                    .filter((file) => /^(libs\/)?(teams|users)\/[^/]+\/[^/]+\/package\.json$/.test(file))
                    .map((file) => [dirname(file), file]),
            );
            // Workspace member that contains `file` (a file or folder path).
            const owner = (file) => {
                for (let dir = file; dir !== '.'; dir = dirname(dir)) {
                    if (manifests.has(dir)) {
                        return dir;
                    }
                }
                return null;
            };
            const declared = new Map();
            const declaredBy = (dir) => {
                if (!declared.has(dir)) {
                    const manifest = JSON.parse(git('show', `${headRef}:${manifests.get(dir)}`));
                    declared.set(
                        dir,
                        new Set(
                            ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'].flatMap(
                                (field) => Object.keys(manifest[field] ?? {}),
                            ),
                        ),
                    );
                }
                return declared.get(dir);
            };

            let matches = [];
            try {
                matches = git(
                    'grep', '-z', '-n', '-I', '-E', '@appbuildergroc/|libs/|\\.\\./', headRef, '--',
                    ...SOURCES, ':(exclude,glob)**/node_modules/**', ':(exclude,glob)**/dist/**',
                ).split('\n').filter(Boolean);
            } catch (error) {
                if (error.status !== 1) {
                    throw error; // Exit 1 means no matches.
                }
            }
            const errors = [];
            for (const match of matches) {
                // "<ref>:<path>\0<line>\0<text>" with -z.
                const [refPath, line, text] = match.split('\0');
                const file = refPath.slice(refPath.indexOf(':') + 1);
                const dir = owner(file);
                for (const [, specifier] of text.matchAll(SPECIFIER)) {
                    const target = specifier.startsWith('../')
                        ? owner(posix.normalize(posix.join(dirname(file), specifier)))
                        : null;
                    if (
                        /^(\.\.\/)+libs\//.test(specifier) ||
                        /^\/?libs\//.test(specifier) ||
                        (target !== null && target !== dir)
                    ) {
                        errors.push({
                            file: `${file}:${line}`,
                            message: `imports ${specifier}${target !== null && target !== dir ? ` (inside ${target})` : ''} by path. Move shared code into a library, import it by its package name and declare it in ${dir ?? 'the'} package.json instead, so changing it rebuilds and redeploys this app.`,
                        });
                        continue;
                    }
                    const name = specifier.match(/^@appbuildergroc\/[^/]+/)?.[0];
                    if (name && dir && !declaredBy(dir).has(name)) {
                        errors.push({
                            file: `${file}:${line}`,
                            message: `imports ${name}, which ${dir}/package.json doesn't declare. Add "${name}": "*" to its dependencies and run npm install from the repo root.`,
                        });
                    }
                }
            }
            return errors;
        },
    },
};

if (!CHECKS[check] || !baseRef || !headRef) {
    console.error('Usage: node .github/scripts/protected-checks.mjs <app-ids|lib-imports> <base-ref> <head-ref>');
    process.exit(2);
}

const { title, run } = CHECKS[check];
const errors = run(git('merge-base', baseRef, headRef).trim());
if (errors.length > 0) {
    for (const { file, message } of errors) {
        console.error(`::error file=${file.replace(/:\d+$/, '')}::${file}: ${message}`);
    }
    writeSummary(`### ${title}\n\n${errors.map(({ file, message }) => `- \`${file}\`: ${message}`).join('\n')}`);
    process.exit(1);
}
console.log(`${title}: OK`);
