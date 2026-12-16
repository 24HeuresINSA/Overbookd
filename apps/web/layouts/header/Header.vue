<template>
  <v-app-bar class="header" height="60" flat>
    <template #prepend>
      <Logo />
    </template>

    <v-app-bar-title class="header__title">
      <v-tooltip v-if="watermark" location="bottom" class="desktop-only">
        <template #activator="{ props }">
          <span v-bind="props" class="watermark">
            {{ watermark }}
          </span>
        </template>
        <p>{{ watermarkTooltipTitle }}</p>
        <p>{{ watermarkTooltipDescription }}</p>
      </v-tooltip>
      <v-chip
        v-if="pastEdition"
        v-bind="editionAccess"
        color="error"
        variant="tonal"
        class="edition-access desktop-only"
      />
      <span class="page-title mobile-only">{{ pageTitle }}</span>
    </v-app-bar-title>

    <template #append>
      <HeaderProfile />
    </template>
  </v-app-bar>
</template>

<script lang="ts" setup>
import Logo from "./Logo.vue";
import HeaderProfile from "./HeaderProfile.vue";
import type { EditionWithLogo } from "@overbookd/http";
import { findPage } from "~/utils/navigation/find-page.utils";
import { editionOrdinal } from "~/utils/edition/edition-label";
import {
  isCetaitMieuxAvant,
  isPreProd,
  PREPROD,
} from "~/utils/navigation/url.constant";

const PREPROD_TOOLTIP_TITLE =
  "Tu es sur la version de pré-production d'Overbookd.";
const PREPROD_TOOLTIP_DESCRIPTION =
  "Les modifications faites sur ce site n'auront pas d'impact sur la version de production.";
const CTMA_TOOLTIP_TITLE =
  "Tu es sur la version \"C'était Mieux Avant\" d'Overbookd.";
const CTMA_TOOLTIP_DESCRIPTION =
  "Le site et les données sont une copie d'Overbookd de l'année précédente.";

const PAST_EDITION_READ_ONLY = "Elle est en lecture seule.";
const PAST_EDITION_OPEN_TO_CORRECTIONS =
  "Elle est ouverte aux corrections des admins et des hards de cette édition.";

const route = useRoute();
const pageTitle = computed<string>(() => findPage(route.path)?.title || "");

const editionStore = useEditionStore();
const pastEdition = computed<EditionWithLogo | undefined>(() =>
  editionStore.isBrowsingPastEdition ? editionStore.selected : undefined,
);
const editionAccess = computed(() =>
  pastEdition.value?.isReadOnly
    ? { prependIcon: "mdi-lock", text: "Lecture seule" }
    : { prependIcon: "mdi-lock-open-variant", text: "Corrections ouvertes" },
);

const watermark = computed<string | undefined>(() => {
  if (isPreProd()) return PREPROD;
  if (isCetaitMieuxAvant()) return "ctma";
  if (pastEdition.value) {
    return pastEdition.value.name ?? `${pastEdition.value.id}ᵉ`;
  }
  return undefined;
});
const watermarkTooltipTitle = computed<string>(() => {
  if (isPreProd()) return PREPROD_TOOLTIP_TITLE;
  if (isCetaitMieuxAvant()) return CTMA_TOOLTIP_TITLE;
  if (pastEdition.value) {
    const { id, name } = pastEdition.value;
    return name
      ? `Tu consultes l'édition ${name}, la ${editionOrdinal(id)}.`
      : `Tu consultes la ${editionOrdinal(id)} édition.`;
  }
  return "";
});
const watermarkTooltipDescription = computed<string>(() => {
  if (isPreProd()) return PREPROD_TOOLTIP_DESCRIPTION;
  if (isCetaitMieuxAvant()) return CTMA_TOOLTIP_DESCRIPTION;
  if (pastEdition.value?.isReadOnly) return PAST_EDITION_READ_ONLY;
  if (pastEdition.value) return PAST_EDITION_OPEN_TO_CORRECTIONS;
  return "";
});
</script>

<style lang="scss" scoped>
.header {
  &__title {
    text-align: center;
    align-content: center;
    height: 100%;
    margin-inline-start: 0;

    .page-title {
      display: none;
      @media screen and (max-width: $mobile-max-width) {
        display: block;
        font-size: 1.15rem;
        font-weight: 500;
      }
    }

    .edition-access {
      margin-left: 12px;
      vertical-align: super;
    }

    .watermark {
      text-transform: uppercase;
      color: #ec0000;
      font-size: 2.8rem;
      font-weight: 500;
      line-height: 1;
      @media screen and (max-width: $mobile-max-width) {
        display: none;
      }
    }
  }
}
</style>
