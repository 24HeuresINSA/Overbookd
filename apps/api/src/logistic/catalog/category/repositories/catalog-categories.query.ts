import { orm } from "../../../../orm";

export const selectCatalogCategory = orm.CatalogCategory.fragment(
  (categories) =>
    categories
      .select("id", "name", "path", "parent")
      .include("owner", (owner) => owner.select("name", "code")),
);
