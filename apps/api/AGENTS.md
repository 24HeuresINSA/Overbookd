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

- Change `prisma/schema.prisma`, create the migration with `pnpm db:plan <name>`, review it, then apply it with `pnpm db:migrate`. A migration already on `main` stays as it is: add a new one.
- Run `pnpm db:generate` when the Prisma contract in `src/generated/` is missing or stale.
- A database created before Prisma 8 must be signed once with `pnpm db:sign` before its first `pnpm db:migrate`.
- Query through `prisma.orm.<Model>`. Share selections as fragments and conditions as functions of `FieldsOf<"Model">` (`src/orm.ts`, `src/common/query/`).
- `updateFirst` and `deleteFirst` return `null` when no row matches: wrap them with `existing(...)` when the row must exist. Tables without a primary key only support `updateAndCount` and `deleteAndCount`, wrapped with `atLeastOne(...)`.
- Give dates as `Date` objects: Prisma refuses text.

## Tests

API unit tests cover pure technical code, such as rendering. Business logic is tested in its domain.
