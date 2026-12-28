import {
  CatalogGear,
  GearSearchBuilder,
  GearSearchOptions,
} from "@overbookd/logistic";
import { SlugifyService } from "@overbookd/slugify";

type FilterableGear = Omit<CatalogGear, "category" | "owner" | "code"> & {
  category: CatalogGear["category"] | null;
};

export function filterGears<T extends FilterableGear>(
  gears: T[],
  options: GearSearchOptions,
): T[] {
  const slug = SlugifyService.applyOnOptional(options.search);
  const category = SlugifyService.applyOnOptional(options.category);
  const owner = SlugifyService.applyOnOptional(options.owner);
  return gears.filter(
    (gear) =>
      new GearSearchBuilder(gear as CatalogGear)
        .addSlugCondition(slug)
        .addCategoryCondition(category)
        .addOwnerCondition(owner)
        .addPonctualUsageCondition(options.ponctualUsage).match,
  );
}
