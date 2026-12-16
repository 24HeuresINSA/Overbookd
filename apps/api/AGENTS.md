# API

NestJS + Prisma. The API adapts the domains to HTTP and to the database.

## Feature module

Model new code on `src/shared-meal/`, `src/charisma-event/` or `src/registration/index/`:

```text
src/<feature>/
  <feature>.module.ts       # wiring only
  <feature>.controller.ts   # routes, permissions, swagger
  <feature>.service.ts      # calls the domain use case, formats the result
  dto/                      # <name>.request.dto.ts / <name>.response.dto.ts
  repository/               # <name>.prisma.ts implementing domain ports
  filter/ or <feature>-error.filter.ts   # domain error -> HTTP 400
```

- **Module:** build the providers with `useFactory` + `inject`, in this order: Prisma repositories (`new PrismaMeals(prisma)`), the domain use case (`new MealSharing(meals, adherents)`), then the service. Services are plain classes; `@Injectable()` remains only in older modules.
- **Permissions:** put `@Permissions(<PERMISSION>)` on each route method, with constants from `@overbookd/permission`. The guard only reads method metadata, so it ignores the decorator on a class. A route without it is open to any logged-in user; `@Public()` opens it to everyone.
- **DTOs:** they implement the shared type from `@overbookd/http` or the domain package.
- **Errors:** each domain error base class gets a filter with `@Catch(<Domain>Error)`.
- **Domain events:** publish them through `DomainEventService`.

## Where business logic goes

- A feature without business rules (plain reads and CRUD, like `src/charisma-period/`) needs no domain: its service queries `PrismaService` directly. Once a rule appears (a business check, a computation, a status transition), move it to a domain behind a port.
- Business logic still in the API is legacy waiting to move to `domains/`.

## Database

- Change `prisma/schema.prisma`, then create a migration with `pnpm db:migrate`. A migration already on `main` stays as it is: add a new one.
- Run `pnpm db:generate` when the Prisma client in `src/generated/` is missing or stale.

## Editions

Each festival edition lives in the same database. Postgres row level security (migration `add_editions`) isolates them:

- Every request runs in one edition: the `x-overbookd-edition` header, or the current edition (the highest id of `edition`) without it. `src/edition/edition.middleware.ts` resolves it into `EditionContext`.
- `PrismaService` scopes each query to that edition: queries see only its rows, and creates fill `edition_id` from it. Do not filter on `editionId` yourself.
- A new table holding data of one edition gets an `edition_id` column with the `current_edition_id()` default and a row level security policy (`is_requested_edition(edition_id)`, or an `EXISTS` on its parent row). Tables without a policy are shared by all editions.
- Read `EditionContext.id` inside a request, never at module load: there is no edition outside a request.
- `EditionContext.runAcrossEditions` lifts the scope (the iCal planning link covers every edition). `EditionContext.runInCurrentEdition` reads the current edition while another one is requested.
- `EditionAccessGuard` enforces the access rules: past editions for admins, hards and vieux only, read only unless an admin unlocks it, then writable by admins and that edition's hards. A hidden edition is reserved to admins and to members allowed to manage editions.
- Starting an edition (`PrismaEditions.startAfter`) archives the previous one: its festival activity, task and borrow ids move to `edition * 100000 + id` and its catalog slugs and paths get an `@<edition>` suffix, so the new edition reuses the original keys. Shared meals without an expense move to the new edition, where they can still be closed.

## Tests

API unit tests cover pure technical code, such as rendering. Business logic is tested in its domain.
