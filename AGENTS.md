# Overbookd

Festival management software for the 24 heures de l'INSA, hosted on GitLab (`24-heures-insa/overbookd-mono`). pnpm monorepo, TypeScript everywhere. Before changing code in `domains/`, `apps/api/` or `apps/web/`, read the `AGENTS.md` there.

## Architecture

| Folder | Holds | Imports from | Unit tests |
|---|---|---|---|
| `constants/` | Constants, their types and type guards, per context | nothing | none |
| `libraries/` | Generic logic (`time`, `list`, `money`…) | nothing | optional |
| `domains/` | Business logic, one package per bounded context | `constants`, `libraries` | mandatory |
| `utils/` | Helpers shared by the apps (`http`, `user`…) | `constants`, `libraries`, `domains`, `utils` | none |
| `apps/` | `api` (NestJS + Prisma) and `web` (Nuxt + Vuetify) | all of the above | yes |

- Each domain package and each app imports only from the layers above it in this table. Types both apps need live in `utils/http` (requests and responses) or in their domain.
- Dependency inversion: a domain declares the ports it needs (types like `SharedMeals`) and receives them through its constructor. The apps implement them (Prisma in the API, HTTP in the web) and inject them. Business rules live in a domain, behind those ports.
- Packages consume each other through their built `dist/`, so a change in a package is only visible to its dependents once rebuilt.

## Running commands

`node_modules` is installed for the Linux image of the dev containers. Run everything that uses it (install, tests, lint, format, prune, build) from the repo root:

- With Docker: through `pnpm dev:exec '<command>'`. When `node_modules` is missing, install with `pnpm dev:exec 'pnpm install --frozen-lockfile'`.
- Without Docker (e.g. a Linux sandbox): directly, as CI does.

The `dev:*`, `db:*` and `version:*` scripts drive Docker or git: run them on the host.

- Tests of one package: `pnpm --filter @overbookd/<name> run test:unit:ci`. First build its workspace dependencies when they changed or have no `dist/`: `pnpm --filter "@overbookd/<name>^..." run build`. The output ends with a coverage table: the result is in the `Test Files` and `Tests` lines above it (`| grep -E 'Test Files|Tests'`).
- Unused exports: `pnpm run prune`. The `run` matters: `pnpm prune` is a built-in pnpm command that removes packages.
- The dev stack (`pnpm dev:*`, app at `https://overbookd.24h.localhost`) is shared: one per machine, possibly in use. Ask before starting, stopping or restarting it, and before `pnpm db:reset`, which wipes the local database. Tests, lint and build run without it; the Prisma scripts (`pnpm db:plan`, `pnpm db:migrate`, `pnpm db:generate`, `pnpm db:seed`) need it running.

## Before finishing

A change is done when:

- `pnpm lint`, then `pnpm format`, report no error.
- `pnpm run typecheck` passes.
- `pnpm run prune` passes.
- The unit tests of every changed package pass.
- Every changed package and its dependents build: `pnpm --filter "...@overbookd/<name>" run build`.

## Workflow

### Issue and branch

- Every change starts from a GitLab issue, opened with a template from `.gitlab/issue_templates/` (`bug` or `feature`) and labelled `Type::…`, `Priority::…` (`1` is the most urgent) and `Scope::…`.
- Branch off `main` as `<issue-number>-<short-english-description>`, a few kebab-case words (`1234-shared-meal-menu`). GitLab suggests a name built from the French issue title: write your own.

### Commits

- Conventional Commits, checked by the `commit-msg` hook (installed by `pnpm ci:init`): `type(scope): short lowercase summary in English #<issue-number>`, e.g. `fix(assignment): save volunteer list filters in url #2713`.
- Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`, `ci`, `prefeat`, `alpha`, `revert`.
- Scope: the business area touched (`assignment`, `shared-meal`, `festival-activity`…), or `api` / `web` / `ci` / `docker` when no feature fits.

### Version commit

Every MR carries exactly one version commit, made once the package changes are done:

1. Rebase the finished branch on `main`.
2. Run `pnpm version:patch:no-sync`. It patches the packages changed since `origin/main` and their dependents, and moves the root `package.json` to the next release candidate (`x.y.z-rc.N`). The `:no-sync` variant leaves the shared dev containers running.
3. Commit only its changes as `chore: update versions #<issue>`.

Always patch, even for a `feat`: the release picks the root minor or major from the commit types. When a rebase conflicts on version lines, or a later commit changes a package the version commit did not patch, drop the version commit and run the script again.

### Merge request

- Target `main`. The MR title becomes the squash commit on `main`: write it as a full conventional commit, `type(scope): summary #<issue>`.
- Write a short description in French of what the MR changes, then `Closes #<issue>` and `/assign me`.
- Copy the issue's labels onto the MR.
- Leave reviewers unassigned.
- CI lints and formats the branch and may push a `style: ✍ run lint and format on all modules` commit: pull before pushing again.

## Code conventions

- Code, identifiers, comments and commit messages are in English. User-facing text (UI labels, notifications, domain error messages) is in French, with inclusive writing using the middle dot: `Le·a bénévole`, `affecté·e`, `Aucun·e utilisateur·ice trouvé·e`.
- Named exports; default exports only where a framework requires them (Nuxt middleware, plugins). Each non-app package exposes its public API through `src/index.ts` and exports only what is used elsewhere.
- Code documents itself. When code needs a comment to explain what it does, rename, extract a well-named function or simplify it instead. Comments hold what the code cannot express: a quirk of the language or of a library, or the reason for an `eslint-disable-next-line`.
- Immutable code: `const` bindings, `readonly` fields, small pure functions. Build new arrays and objects (spread, `map` / `filter` / `reduce`, `toSorted`) instead of changing existing ones or parameters in place. Update framework state (Pinia state, Vue refs) by assigning it a new value.
- Before adding a new pattern, look at a sibling file and follow its patterns.
