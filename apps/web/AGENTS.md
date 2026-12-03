# Web

Nuxt single-page app with Vuetify and Pinia.

## Data flow

page or component → Pinia store → repository → API

- **Repositories** (`repositories/`): `XRepository` classes with a `basePath` and static methods calling `HttpClient`. A repository that adapts a domain port is an instance class implementing it (`AssignmentsRepository implements Assignments`).
- **Stores** (`stores/`): Pinia options stores (`useXStore`). An action calls the repository, returns early on `isHttpError(res)` (the HTTP layer has already shown the failure), then assigns the new state. Dates arrive as strings: convert them with the helpers in `utils/http/cast-date/` (`castPeriodWithDate`…). Confirm success with `sendSuccessNotification("…")`.

## Components

- Atomic design: `components/atoms/`, `molecules/` and `organisms/`.
- Order: `<template>`, `<script lang="ts" setup>`, `<style>`.
- Use `<style lang="scss" scoped>` when the styles need SCSS: variables from `assets/variables.scss` (`$card-gap`…, injected automatically), nesting with `&` (`&__item`, `&:hover`), mixins. Otherwise use plain CSS: `<style scoped>`, without `lang`.
- Auto-imported: Vue and Nuxt APIs, stores, and components (by file name, without their folder prefix). Import the rest explicitly: composables from `~/composable/`, helpers from `~/utils/`, web-only logic from `~/domain/`.
- Props use the runtime object syntax with `PropType`, emits the array syntax (`defineEmits(["close", "confirm"])`). Type refs and computeds explicitly (`ref<string>("")`).
- Build the UI from Vuetify components and their props (`text`, `prepend-icon`, `color`, `variant`), before custom markup and styles.
- Handle mobile with `layoutStore.isMobile` in scripts, the `desktop-only` / `mobile-only` classes, and in styles `@media screen and (max-width: $mobile-max-width)`.

## Pages

- Page URLs are constants in `@overbookd/web-page`.
- Declare each page in `utils/navigation/pages/*.ts` with its `permission`: `middleware/03.routing.global.ts` only protects the pages listed there. A page with a route parameter matches its parent entry through `hasParam`.

## Other folders

- `utils/`: helpers by feature, the HTTP client and the navigation config. Search it before writing a new helper.
- `domain/`: business logic only the web app uses. Logic shared with the API goes in `domains/`.

## Tests

Unit tests cover the pure logic in `utils/` and `domain/`.
