# Domains

One package per bounded context of the festival, holding its business logic. The same word means different things across contexts (a "volunteer" in registration is not one in assignment), which is why each package stands alone. Domains are framework-free, and so is any third-party dependency they add.

## Structure

- One folder per use case or aggregate (`src/meal-sharing/`, `src/festival-activity/preparation/`).
- A use case is a class that receives its ports through the constructor (`new MealSharing(sharedMeals, adherents)`) and exposes async methods.
- Errors: one base class per area (`export class MealSharingError extends Error {}`), with its subclasses in `<area>.error.ts` and French messages. A new base class needs an exception filter in the API to become an HTTP 400.
- Type-only symbols use `import type` / `export type`.

## Tests

A domain change is done when every changed rule has a scenario test.

- Tests are business scenarios: descriptions and test data use named personas (`noel`, `lea`, `julie`…).
- Ports are faked with in-memory implementations in `*.inmemory.ts` (`InMemorySharedMeals implements SharedMeals`).
- Shared fixtures go in `*.fake.ts`, `*.factory.ts` or `*.test-utils.ts`, next to the tests.

## New domain package

Copy a package that has tests, rename it `@overbookd/<name>`, and keep its scripts and config files.
