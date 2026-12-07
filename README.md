# appbuildergroc

One home for the Datadog Apps of every team and person in the organization:
one npm workspace with a single root `package-lock.json`, and shared libraries
without versions. Every app builds from the libraries on `main`, so changing a
library changes every app that uses it: the PR must build and test those apps,
and the merge redeploys them live.

## Layout

```
package.json                 workspace root: workspaces, shared toolchain, React overrides
package-lock.json            the one lockfile for every app and library
teams/<folder>/<app>/        team-owned apps
users/<folder>/<app>/        personal or experimental apps
libs/teams/<folder>/<lib>/   team-owned shared libraries
libs/users/<folder>/<lib>/   personal shared libraries
```

- Folder names are up to you. Ownership comes only from `.github/CODEOWNERS`.
- An app is a workspace folder holding `datadog-app.config.json`. A library
  is a workspace folder under `libs/` with a `package.json` named
  `@appbuildergroc/<lib>`.
- The build toolchain (Vite, TypeScript, ESLint, the Datadog Apps CLI) is
  installed once at the root. Apps declare only their runtime dependencies.
- The root `overrides` pin one React version for the whole repo, so apps and
  React libraries share one copy.

## Shared libraries

A library ships TypeScript source (`"exports": { ".": "./src/index.ts" }`);
each app bundles it at build time. Its `version` stays `0.0.0`.

- **Find one:** `node .github/scripts/list-libs.mjs` lists every library with
  its exports and the apps that use it.
- **Use one:** add `"@appbuildergroc/<lib>": "*"` to the app's `dependencies`, run
  `npm install` from the repo root, and import it by package name. npm links
  the library folder; `*` always means the code on `main`.
- **Change one:** edit it like any other code. The PR builds, typechecks and
  tests every app that uses it, directly or through another library, and the
  merge redeploys all of them. You may update those apps in the same PR.

The library's author or editor is responsible for not breaking the apps that
use it. Their owners aren't asked to review. An app that needs the old
behavior doesn't pin a version: copy the library to a new one and switch the
app to it.

Rules, enforced by the required **Protected checks**:

- Every app the PR affects must typecheck, pass its tests and build.
- Import a library only by its package name, and declare it in the importing
  app's or library's `package.json`. An undeclared import or a relative path
  into `libs/` hides the use from the dependency graph, so later library
  changes wouldn't rebuild or redeploy that app.
- A library's third-party packages go in its `dependencies`; React, DRUIDS
  and other packages the app must provide go in `peerDependencies`.

## Deploys

`.github/workflows/deploy-apps.yml` runs on every push to `main` and deploys,
**live**, every app the merge affects:

- apps whose own folder changed;
- apps that use a changed library, directly or through another library;
- apps whose resolved third-party packages changed in `package-lock.json`;
- every app when the root `package.json`, `.npmrc`, `tsconfig.base.json` or
  the root toolchain's packages change.

The detect job's summary lists each app and why it deploys. Each app deploys
in its own job: if some fail, re-run them, or revert the PR to roll every
affected app back.

Deploys authenticate with the `DATADOG_API_KEY` and `DATADOG_APP_KEY`
repository secrets (set them with
`npm create @datadog/apps@latest -- --set-secrets`). The app key should belong
to a service account: every deployed app is owned by the key's owner. Each
app's `datadogSite` in `datadog-app.config.json` selects the site it deploys to.

The app key must have the Apps scope and be registered for Actions API access
(the app key's **Actions API Access** toggle, or
`PUT /api/v2/actions/app_key_registrations/<appKeyId>`). Otherwise every
upload fails with `HTTP 403 actions API access is not enabled on this application key`.

## Checks and merging

No approval is required: authors merge their own PRs. Two required statuses
block a merge, `protected-checks` and `protected-builds`, from
`.github/workflows/protected-checks.yml`. They run from `main`'s copy of the
workflow, so a PR can't change what is checked:

- a new or changed app reuses another app's `id`;
- a library import is undeclared or uses a relative path;
- an affected app or library fails to typecheck, test or build. A library is
  affected like an app: its own files, a library it uses, or the root files.

The advisory "App checks" flag a changed `id`, React ranges that don't match
the root `overrides`, lint errors and invalid CODEOWNERS lines.

Reviewers are optional. GitHub requests the CODEOWNERS of the files a PR
changes, and `.github/workflows/request-reviewers.yml` also requests the
owners of every app that uses a library the PR changes, so they see the
change before it redeploys their app. Neither blocks the merge. Users are
requested with the workflow's token. GitHub does not let that token request
team reviewers: to request team owners too, add a `DATADOG_APPS_REVIEWERS_TOKEN`
repository secret (a GitHub App token or fine-grained token with pull requests:
write and organization members: read). Without it the job summary lists the
teams it skipped.

A PR may change any number of apps and libraries.

### Required status checks

Add a branch ruleset on the default branch (Settings → Rules → Rulesets) that
requires the `protected-checks` and `protected-builds` statuses from GitHub
Actions, with no review rule. `npm create @datadog/apps@latest -- <repo>
--monorepo --github-repo OWNER/REPO` creates it when you have admin rights.

## Dependencies

- Run `npm install` only at the repo root, with `-w <folder>` to add a package
  to one app or library: `npm install date-fns -w teams/my-team/my-app`.
- Commit the root `package-lock.json` with the change. Never add a lockfile in
  an app or library folder.
- On a lockfile conflict, take `main`'s `package-lock.json` and run
  `npm install` at the root again; never merge it by hand.
- `.npmrc` points the `@appbuildergroc` scope at an unreachable registry: those
  names exist only in `libs/`, so npm fails instead of installing a package
  someone publishes under the same name.

See [CONTRIBUTING.md](CONTRIBUTING.md) to add an app or a library.
