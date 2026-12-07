# Contributing: add an app or a library

Prerequisite: Node.js 22.18+ (tests run TypeScript directly with `node --test`).

```bash
npm ci            # once, at the repo root
```

## Add an app

1. Pick a folder: `teams/<folder>/<app>/` for a team app,
   `users/<folder>/<app>/` for a personal one. Optionally add a CODEOWNERS
   line for the folder.
2. From the repo root, create it:
   ```bash
   npm create @datadog/apps@latest -- teams/<folder>/<app> --name "<App name>"
   ```
   Add `--site <site>` to deploy to another Datadog site than the repo's
   other apps, or `--identifier <id>` to deploy to an App Builder app that
   already has that id. The command also updates the root
   `package-lock.json`, so it can't be combined with `--skip-post-scaffold`.
3. Commit the new folder and the root `package-lock.json`.

Never change an existing app's `id`: the first deploy registers the app under
it, and a new `id` creates a second app. Reusing another app's `id` blocks the
merge.

## Build and test locally

```bash
npm run dev -w teams/<folder>/<app>         # http://localhost:5173/, nothing is uploaded
npm run typecheck -w teams/<folder>/<app>
npm test -w teams/<folder>/<app>            # if the app has tests
npm run build -w teams/<folder>/<app>       # what the PR check and the deploy run
```

## Add or change a library

1. Create it from the repo root:
   ```bash
   npm create @datadog/apps@latest -- --lib libs/teams/<folder>/<lib>
   ```
   (or `libs/users/<folder>/<lib>`). It creates a `package.json` named
   `@appbuildergroc/<lib>` (`"version": "0.0.0"`, `"private": true`,
   `"exports": { ".": "./src/index.ts" }`, `test` and `typecheck` scripts), a
   `tsconfig.json` extending `../../../../tsconfig.base.json`, and a starter
   test.
2. Put its third-party packages in `dependencies` and anything the app must
   provide (React, DRUIDS) in `peerDependencies`.
3. Use it from an app with `"@appbuildergroc/<lib>": "*"` and `npm install` at the root.

Before changing a library, run `node .github/scripts/list-libs.mjs` to see
which apps use it. The PR builds and tests all of them, and the merge
redeploys them live. If a change breaks one, fix that app in the same PR or
change the library differently. Tests in the library are the main safety net:
most apps only typecheck and build.

## Open a PR and merge

Merge your own PR once `protected-checks` and `protected-builds` pass. The
merge deploys every affected app; follow the run in the Actions tab.

## Migrating an existing app

- Move it into its folder, delete its own `package-lock.json` and
  `node_modules`, move its build tooling out of `devDependencies` (the root
  provides it), point `tsconfig.json` at `../../../tsconfig.base.json`, and
  run `npm install` at the root.
- Before the first merge, open the app in App Builder, open **Who has
  access?**, and give the identity that owns this repo's deploy keys the
  **Editor** role. Otherwise the upload fails with
  `403 you are not allowed to modify one or more provided apps`.

## Action Catalog Connections

If the app calls an action with a `connectionId`, share that connection with
the deploy identity as **Resolver** before merging. Otherwise the upload fails
with `403 ... not allowed to resolve one or more provided connections`.

## After the first deploy

If the app reads Datadog telemetry or uses a connection, open it in App
Builder, then **⚙️ → App Identity → Run as**, and pick a real user. CI-created
apps otherwise run as the deploy identity.
