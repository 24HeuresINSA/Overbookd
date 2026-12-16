import type { EditionDates, EditionSettings } from "@overbookd/edition";
import type { EditionWithLogo, HttpStringified } from "@overbookd/http";
import { updateItemToList } from "@overbookd/list";
import { EditionRepository } from "~/repositories/edition.repository";
import { isHttpError } from "~/utils/http/http-error.utils";
import { editionOrdinal } from "~/utils/edition/edition-label";
import {
  EDITION_QUERY_PARAM,
  readSelectedEdition,
  saveSelectedEdition,
} from "~/utils/edition/selected-edition";

type State = {
  current?: EditionWithLogo;
  editions: EditionWithLogo[];
  selectedId?: number;
  logos: Record<number, string>;
};

export const useEditionStore = defineStore("edition", {
  state: (): State => ({
    current: undefined,
    editions: [],
    selectedId: readSelectedEdition(),
    logos: {},
  }),
  getters: {
    selected(state): EditionWithLogo | undefined {
      if (state.selectedId === undefined) return state.current;
      const selected = state.editions.find(({ id }) => id === state.selectedId);
      return selected ?? state.current;
    },
    isBrowsingPastEdition(): boolean {
      if (!this.selected || !this.current) return false;
      return this.selected.id !== this.current.id;
    },
    canBrowsePastEditions(state): boolean {
      return state.editions.length > 1;
    },
  },
  actions: {
    async fetchCurrent() {
      const res = await EditionRepository.getCurrent();
      if (isHttpError(res)) return;
      this.current = castEditionWithDate(res);
      if (this.selectedId === this.current.id) this.unselect();
    },

    async fetchVisible() {
      const res = await EditionRepository.getVisible();
      if (isHttpError(res)) return;
      this.editions = res.map(castEditionWithDate);
      const isSelectedVisible = this.editions.some(
        ({ id }) => id === this.selectedId,
      );
      if (this.selectedId !== undefined && !isSelectedVisible) {
        this.unselect();
        reloadInEdition(undefined);
        return;
      }
      await this.fetchLogos();
    },

    async fetchLogos() {
      const missing = this.editions.filter(
        ({ id, hasLogo }) => hasLogo && !this.logos[id],
      );
      const logos = await Promise.all(
        missing.map(async ({ id }) => {
          const logo = await EditionRepository.getLogo(id);
          return isHttpError(logo) ? [] : [[id, logo] as const];
        }),
      );
      this.logos = { ...this.logos, ...Object.fromEntries(logos.flat()) };
    },

    async uploadLogo(id: number, logo: FormData) {
      const res = await EditionRepository.uploadLogo(id, logo);
      if (isHttpError(res)) return;
      const image = await EditionRepository.getLogo(id);
      if (isHttpError(image)) return;
      sendSuccessNotification(
        `Le logo de la ${editionOrdinal(id)} édition a été mis à jour`,
      );
      this._replace(castEditionWithDate(res));
      this.logos = { ...this.logos, [id]: image };
    },

    unselect() {
      saveSelectedEdition(undefined);
      this.selectedId = undefined;
    },

    select(id: number) {
      const selected = id === this.current?.id ? undefined : id;
      saveSelectedEdition(selected);
      reloadInEdition(selected);
    },

    async startNext(dates: EditionDates) {
      const res = await EditionRepository.startNext(dates);
      if (isHttpError(res)) return;
      sendSuccessNotification(`La ${editionOrdinal(res.id)} édition a démarré`);
      this.unselect();
      window.location.reload();
    },

    async reschedule(dates: EditionDates) {
      const res = await EditionRepository.reschedule(dates);
      if (isHttpError(res)) return;
      sendSuccessNotification("Les dates de l'édition ont été modifiées");
      const current = castEditionWithDate(res);
      this.current = current;
      this._replace(current);
    },

    async configure(id: number, settings: EditionSettings) {
      const res = await EditionRepository.configure(id, settings);
      if (isHttpError(res)) return;
      sendSuccessNotification(
        `La ${editionOrdinal(id)} édition est enregistrée`,
      );
      this._replace(castEditionWithDate(res));
    },

    _replace(edition: EditionWithLogo) {
      const index = this.editions.findIndex(({ id }) => id === edition.id);
      if (index === -1) return;
      this.editions = updateItemToList(this.editions, index, edition);
    },
  },
});

function reloadInEdition(edition: number | undefined) {
  const url = new URL(window.location.href);
  if (edition === undefined) url.searchParams.delete(EDITION_QUERY_PARAM);
  else url.searchParams.set(EDITION_QUERY_PARAM, edition.toString());
  window.location.replace(url);
}

function castEditionWithDate(
  edition: HttpStringified<EditionWithLogo>,
): EditionWithLogo {
  return {
    ...edition,
    eventStart: edition.eventStart ? new Date(edition.eventStart) : null,
    orgaWeekStart: edition.orgaWeekStart
      ? new Date(edition.orgaWeekStart)
      : null,
  };
}
