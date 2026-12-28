import { orm } from "../../../../orm";

export const selectCatalogSignage = orm.CatalogSignage.fragment((signages) =>
  signages.select("id", "name", "type"),
);
