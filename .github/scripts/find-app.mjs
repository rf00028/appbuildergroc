// Prints the folder of the app whose datadog-app.config.json has the given id.
// Exits non-zero when no app or more than one app has that id.
// Usage: node .github/scripts/find-app.mjs <id>
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { APP_CONFIG } from './lib/apps.mjs';

const [id] = process.argv.slice(2);
if (!id) {
    console.error('Usage: node .github/scripts/find-app.mjs <app-id>');
    process.exit(2);
}

const SKIP = new Set(['node_modules', 'dist', '.git']);
const configs = [];
const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory() && !SKIP.has(entry.name)) {
            walk(join(dir, entry.name));
        } else if (entry.isFile() && entry.name === APP_CONFIG) {
            configs.push(dir);
        }
    }
};
for (const root of ['teams', 'users']) {
    if (existsSync(root)) {
        walk(root);
    }
}

const matches = configs.filter((dir) => {
    try {
        return JSON.parse(readFileSync(join(dir, APP_CONFIG), 'utf8')).id === id;
    } catch {
        console.error(`warning: ${join(dir, APP_CONFIG)} is not valid JSON`);
        return false;
    }
});

if (matches.length === 1) {
    console.log(matches[0]);
} else if (matches.length === 0) {
    console.error(`No app under teams/ or users/ has id ${id}.`);
    process.exit(1);
} else {
    console.error(`More than one app has id ${id}:\n${matches.join('\n')}`);
    process.exit(1);
}
