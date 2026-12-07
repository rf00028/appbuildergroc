// Checks that every app and library asks for the React version the root
// `overrides` pin, so all of them bundle one copy of React. Advisory: the
// overrides already force one version; a mismatch here only means a
// package.json says something different from what gets installed.
// Usage: node .github/scripts/validate-workspace.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = JSON.parse(readFileSync('package.json', 'utf8'));
const expected = { react: root.overrides?.react, 'react-dom': root.overrides?.['react-dom'] };
const expectedTypes = {
    '@types/react': root.devDependencies?.['@types/react'],
    '@types/react-dom': root.devDependencies?.['@types/react-dom'],
};
const missing = Object.entries({ ...expected, ...expectedTypes }).filter(([, range]) => !range);
if (missing.length > 0) {
    console.error(`::error file=package.json::Root package.json is missing ranges for ${missing.map(([name]) => name).join(', ')}.`);
    process.exit(1);
}

const folders = (dir, depth) =>
    depth === 0
        ? [dir]
        : existsSync(dir)
          ? readdirSync(dir, { withFileTypes: true })
                .filter((entry) => entry.isDirectory())
                .flatMap((entry) => folders(join(dir, entry.name), depth - 1))
          : [];
const workspaces = [...folders('teams', 2), ...folders('users', 2), ...folders('libs/teams', 2), ...folders('libs/users', 2)]
    .filter((dir) => existsSync(join(dir, 'package.json')));

const mismatches = [];
for (const dir of workspaces) {
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    for (const [name, range] of Object.entries(expected)) {
        for (const field of ['dependencies', 'peerDependencies']) {
            if (manifest[field]?.[name] && manifest[field][name] !== range) {
                mismatches.push(`${dir}/package.json: ${field}.${name} is ${manifest[field][name]}, root overrides pin ${range}`);
            }
        }
    }
    for (const [name, range] of Object.entries(expectedTypes)) {
        const declared = manifest.devDependencies?.[name] ?? manifest.dependencies?.[name];
        if (declared && declared !== range) {
            mismatches.push(`${dir}/package.json: ${name} is ${declared}, root uses ${range}`);
        }
    }
}

if (mismatches.length > 0) {
    for (const mismatch of mismatches) {
        console.error(`::error::${mismatch}`);
    }
    process.exit(1);
}
console.log(`React ranges match the root overrides in ${workspaces.length} workspaces.`);
