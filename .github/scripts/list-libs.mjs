// Lists the shared libraries under libs/: package name, description, exported
// names and the apps that use each one (directly or through another library),
// read from the working tree's package-lock.json. Run it before writing a
// helper an existing library may already provide, and before changing a
// library, to see whose apps the change rebuilds and redeploys.
// Usage: node .github/scripts/list-libs.mjs
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { closure, workingLockfile } from './lib/workspace.mjs';

const lockfile = workingLockfile();
const packages = lockfile?.packages ?? {};
const LIB = /^libs\/(teams|users)\/[^/]+\/[^/]+$/;
const APP = /^(teams|users)\/[^/]+\/[^/]+$/;

const usersOf = new Map();
for (const app of Object.keys(packages).filter((key) => APP.test(key) && existsSync(join(key, 'datadog-app.config.json')))) {
    for (const lib of closure(lockfile, app).libs) {
        usersOf.set(lib, [...(usersOf.get(lib) ?? []), app]);
    }
}

const exportedNames = (source) =>
    [...source.matchAll(/^export (?:const|function|class|async function|interface|type) (\w+)/gm)].map((match) => match[1]);

const libs = Object.keys(packages).filter((key) => LIB.test(key) && existsSync(join(key, 'package.json')));
if (libs.length === 0) {
    console.log('No shared libraries yet.');
}
for (const dir of libs.sort()) {
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const entry = join(dir, manifest.exports?.['.'] ?? manifest.main ?? 'src/index.ts');
    const names = existsSync(entry) ? exportedNames(readFileSync(entry, 'utf8')) : [];
    const apps = usersOf.get(dir) ?? [];
    console.log(`${manifest.name}  (${dir})`);
    if (manifest.description) {
        console.log(`  ${manifest.description}`);
    }
    console.log(`  exports: ${names.join(', ') || '(none found)'}`);
    console.log(`  used by: ${apps.join(', ') || '(no apps)'}`);
    console.log(`  use it:  add "${manifest.name}": "*" to the app's dependencies, then npm install from the repo root`);
    console.log('');
}
