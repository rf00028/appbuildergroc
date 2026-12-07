# CI/CD

Four workflows, all in `.github/workflows/`:

- `protected-checks.yml` (required; runs from `main` under `pull_request_target`): blocks a PR that reuses another app's `id` or imports a library without declaring it, then typechecks, tests and builds every app and library the PR affects. The required statuses are `protected-checks` and `protected-builds`.
- `app-checks.yml` (advisory): app `id` changes, React ranges against the root `overrides`, lint, CODEOWNERS errors.
- `request-reviewers.yml` (optional reviewers, never blocks): when a PR changes a library, requests the CODEOWNERS of every app that uses it, directly or through another library. GitHub already requests owners of the files the PR changes. User owners are requested with `GITHUB_TOKEN`; team owners only when the optional `DATADOG_APPS_REVIEWERS_TOKEN` repository secret is set (a GitHub App token or fine-grained token with pull requests: write and organization members: read), because `GITHUB_TOKEN` cannot request teams. Otherwise the job summary lists the skipped teams.
- `deploy-apps.yml`: on every push to `main`, deploys and publishes each affected app with `DataDog/apps-github-action`, one job per app.

`node .github/scripts/affected-apps.mjs <base> <head>` decides what a change affects; the PR check and the deploy both use it, and each run's summary lists why each app is included. An app is affected when its own folder changes, when a library it uses changes (directly or through another library), when a third-party package it resolves to changes in `package-lock.json`, or when a root build file changes (`package.json`, `.npmrc`, `tsconfig.base.json`, or the root toolchain's packages).

Deploys install once with `npm ci` at the repo root, then run the action with `install-command: 'true'`: `npm ci` inside a workspace member reinstalls the root without the CLI and Vite.

Re-deploying updates the existing Datadog App because each app keeps a stable `id` in `datadog-app.config.json`. The action publishes each upload live.

## Required secrets

Deploys authenticate with `DATADOG_API_KEY` and `DATADOG_APP_KEY` repository secrets, ideally from a service account (every deployed app is owned by the key's owner). The app key needs the Apps scope and must be registered for Actions API access (the key's **Actions API Access** toggle, or `PUT /api/v2/actions/app_key_registrations/<appKeyId>`); otherwise every upload fails with `HTTP 403 actions API access is not enabled on this application key`. Each app's `datadogSite` in `datadog-app.config.json` selects the Datadog site it deploys to.
