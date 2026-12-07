# Grocery List

This app is part of the appbuildergroc npm workspace. Shared guidance — including layout, dependencies, testing policy, and how changes ship — lives at the workspace root; read it before assuming anything not covered below.

## Read relevant guides
- Embedded app context / routing / storage: ../../../docs/agents/runtime-context.md
- Backend functions (*.backend.ts): ../../../docs/agents/backend-functions.md
- Local dev / auth / build / upload: ../../../docs/agents/build-upload-auth.md
- CI/CD (GitHub Actions deploy workflow): ../../../docs/agents/cicd.md
- Data access (DDSQL vs. Action Catalog, Connections, datastores): ../../../docs/agents/data.md
- Triggering or polling Workflow Automation from a backend function: ../../../docs/agents/workflow-automation.md
- Upgrading `@datadog/vite-plugin` or `@datadog/action-catalog`: ../../../docs/agents/upgrading.md
- Repo rules (layout, shared libraries, dependencies, checks, deploys): ../../../AGENTS.md

## This app
- This app owns its unique `id` in `./datadog-app.config.json` — never share or copy it.
- Never change `datadogSite` in `datadog-app.config.json` unless the user asks. Deploys authenticate with credentials for the site already set, so changing it makes the next deploy fail. A missing login or 401 is not a site problem: report it instead of editing the site.
- Run locally: `npm run dev -w users/rf00028/grocery-list` (from the workspace root) or `npm run dev` (from this directory).
- In a sandbox with no Datadog login or API keys, don't run `datadog-apps auth login` (its OAuth can't complete there); start `npx vite --host 0.0.0.0 --port <port> --strictPort` in the background from this directory, without editing `vite.config.ts`. Backend functions still work when Datadog previews the app, without that login. See ../../../docs/agents/build-upload-auth.md.
- Build: `npm run build -w users/rf00028/grocery-list`.

## Testing

Storybook stories are not required for this app right now — skip them unless explicitly asked. Playwright is still encouraged for browser validation when available, especially for visual/design changes. Validate with `npm run dev`, `npm run build`, and `npm run typecheck`/`npm run lint`.

## Rules
- Keep secret-dependent work and privileged API calls in backend functions.
- Never hardcode API keys, app keys, or OAuth tokens.
- The app runs in a sandboxed iframe. Make no assumptions about the URL or path that the app loads under: Datadog can change them at any time. The files of the app are always at the root of its origin: refer to them with paths from the root, such as `/foo/bar/baz.css`, or import them through Vite. Never use paths that resolve against the page path. Keep `base: '/'` in `vite.config.ts`. For details, read ../../../docs/agents/runtime-context.md.
- Each upload adds the `tags` in `datadog-app.config.json` to the app, plus `surface:<surface id>` tags the build adds for embedding inputs the app uses. Uploads never remove tags: removing one from the config leaves it on the app until someone removes it in the App Builder UI. Add a `surface:` tag yourself (for example `surface:datadog.dashboard`) when the app is meant for a surface whose inputs it doesn't read.
- Prefer the generated npm scripts; this workspace uses npm.
- For any dependency, lockfile, library or pull-request change, follow ../../../AGENTS.md. Run `npm install` only from the repo root; never create an app-local lockfile.
- Merging deploys this app live. CI also redeploys it whenever a library it uses changes.
