# AGENTS.md

Shared repo of Datadog Apps: one npm workspace with a single root
`package-lock.json`. Apps are folders holding `datadog-app.config.json` under
`teams/<folder>/<app>/` or `users/<folder>/<app>/`. Shared libraries are
`@appbuildergroc/<lib>` packages under `libs/teams/<folder>/<lib>/` or
`libs/users/<folder>/<lib>/`. Libraries have no versions: every app builds
from the library code on `main`. Merging to `main` deploys every affected app
live.

## Before you start: update to the latest `main`

Do this first. Your checkout may be hours old, and these rules, the scripts in
`.github/scripts/`, the libraries and the lockfile change often.

```bash
git fetch origin main
git merge-base --is-ancestor origin/main HEAD && echo "up to date" || git rebase origin/main
npm ci --no-audit
```

If the rebase conflicts, run `git rebase --abort` and `git merge origin/main`
instead. If `package-lock.json` conflicts (two PRs that add apps nearby
conflict there), don't resolve it by hand: regenerate it from `main`'s copy,
as in "Fixing the lockfile" below. Then re-read this file from the top: it may
have changed.

Branch from `origin/main`, never from another open PR's branch. A PR that is
squash-merged leaves its commits behind, so a branch built on it conflicts with
`main` on every file it touched. If you did, move your own commits onto `main`
with `git rebase --onto origin/main <last commit of the other PR>`.

## Work on an existing app

Find the app folder by its `id`:

```bash
node .github/scripts/find-app.mjs <id>
```

If no folder or more than one folder matches, stop and report it. Do not guess.

## Create a new app

1. If the user did not name a team folder, ask. The default is
   `users/<github-handle>/<app>`.
2. From the repo root, run
   `npm create @datadog/apps@latest -- <teams|users>/<folder>/<app> --name "<App name>" -y`.
   If the request carries an app id, it is the App Builder app this code
   deploys to: pass it verbatim with `--identifier <id>`. The command creates
   the folder, uses the Datadog site the repo's other apps use, and updates
   the root `package-lock.json` itself. Don't pass `--skip-post-scaffold`,
   don't move the folder afterwards, and don't run `npm install` inside it.
   See "Add an app" in `CONTRIBUTING.md`.
3. Commit the new folder and the root `package-lock.json` the command updated.

## Use or change a shared library

- **Look first:** before writing a helper an app needs (formatting, parsing,
  API wrappers, shared components), run `node .github/scripts/list-libs.mjs`.
  It lists every library with its exports and the apps that use it. Use a
  library that already does the job instead of copying it. If the user names a
  library, use that one.
- **Create one:** from the repo root, run
  `npm create @datadog/apps@latest -- --lib libs/<teams|users>/<folder>/<lib> -y`,
  then fill in `src/` and its tests.
- **Use one:** add `"@appbuildergroc/<lib>": "*"` to the app's `dependencies`, run
  `npm install` at the repo root, and import it by package name
  (`import { … } from '@appbuildergroc/<lib>'`). Never import a library by relative
  path, and never import one the app's `package.json` doesn't declare: the
  required checks fail both.
- **Change one:** every app that uses the library gets the change on merge,
  and the merge redeploys them live. Before editing, run `list-libs.mjs` and
  note the apps under "used by". Keep the library's existing exports working;
  add a new export instead of changing an existing one's behavior unless the
  user asked for that. Add or update the library's tests. Then typecheck,
  test and build every app that uses it (see the checklist below). If one
  breaks, fix it in the same PR or change the library differently.
- **Need the old behavior for one app?** There are no versions to pin. Copy
  the library to a new library and switch that app to it.
- A library's third-party packages go in its `dependencies`; React, DRUIDS
  and other packages the app must provide go in `peerDependencies`.

## Rules

- Never change an existing app's `id`. A new `id` creates a second app.
- Never change an app's `datadogSite` unless the user asks. The repo deploys
  with keys for one Datadog site, so an app on another site fails its deploy.
- Run `npm install` and `npm ci` only at the repo root. Add a package to one
  workspace with `-w <folder>`. Never create a lockfile or `node_modules` in
  an app or library folder, and never edit `package-lock.json` by hand.
- Build tooling (Vite, TypeScript, ESLint, `@datadog/apps-cli`) lives in the
  root `package.json`; don't add it to an app. Changing a root file
  (`package.json`, `.npmrc`, `tsconfig.base.json`) rebuilds and redeploys
  every app.
- Keep `react` and `react-dom` at the ranges in the root `overrides`.
- A PR may change several apps and libraries. Don't change other people's
  apps except to keep them working after a library change.
- Read any nested `AGENTS.md` in the app folder before editing.

The required checks (`protected-checks`, `protected-builds`) block a merge
that reuses another app's `id`, imports a library without declaring it or by
relative path, or breaks the typecheck, tests or build of any app or library
the PR affects. Follow these rules even when the checks pass.

## Before opening or updating a pull request

1. Update to the latest `main` again, as in "Before you start". Other PRs
   merge while you work.
2. Commit, then see what your change affects and run the checks from the repo
   root:
   ```bash
   node .github/scripts/affected-apps.mjs origin/main HEAD
   node .github/scripts/protected-checks.mjs app-ids origin/main HEAD
   node .github/scripts/protected-checks.mjs lib-imports origin/main HEAD
   node .github/scripts/check-app-ids.mjs origin/main
   node .github/scripts/validate-workspace.mjs
   npm run lint
   ```
3. For every folder in `targets=` from the first command, run
   `npm run typecheck --if-present -w <folder>`,
   `npm test --if-present -w <folder>` and
   `npm run build --if-present -w <folder>`, and fix every failure.
4. Commit the root `package-lock.json` with any `package.json` change.
5. Check the lockfile the way CI does, from a tree with no `node_modules`:
   ```bash
   rm -rf node_modules && npm ci --dry-run --ignore-scripts
   ```
   It must pass. If it prints `Missing: … from lock file` or any other
   `npm ci` error, fix the lockfile as below, commit it, and run the check
   again. Don't open the PR until it passes. A build with `-w <folder>` passes
   even when the lockfile is broken, so it doesn't prove this.

## Fixing the lockfile

Use this whenever `package-lock.json` conflicts, `npm ci` reports it out of
sync, or a rebase touched it. Never edit it by hand, and never resolve its
conflict markers.

```bash
git checkout origin/main -- package-lock.json
rm -rf node_modules
npx -y npm@10 install --package-lock-only --ignore-scripts
rm -rf node_modules && npm ci --dry-run --ignore-scripts
git add package-lock.json
```

Run it with npm 10 (Node 22's npm, what CI uses): a lockfile written by npm 11
has failed `npm ci` in CI. If an app's `package.json` changed on your branch,
the install step picks that up; otherwise the lockfile only gains your app's
entries.
