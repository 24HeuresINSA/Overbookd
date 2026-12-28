import { CatalogGear, GearReferenceCodeGenerator } from "@overbookd/logistic";
import { orm } from "../../orm";

const GEAR = ["id", "name", "isPonctualUsage", "isConsumable", "slug"] as const;

export const selectGear = orm.CatalogGear.fragment((gears) =>
  gears
    .select(...GEAR)
    .include("category", (category) =>
      category
        .select("id", "name", "path")
        .include("owner", (owner) => owner.select("name", "code")),
    ),
);

type DatabaseGear = {
  id: number;
  name: string;
  slug: string;
  category: {
    owner: { name: string; code: string } | null;
    id: number;
    name: string;
    path: string;
  } | null;
  isPonctualUsage: boolean;
  isConsumable: boolean;
};

export function convertGearToApiContract(gear: DatabaseGear): CatalogGear {
  const baseGear = {
    name: gear.name,
    slug: gear.slug,
    id: gear.id,
    isPonctualUsage: gear.isPonctualUsage,
    isConsumable: gear.isConsumable,
  };
  const category = gear.category
    ? {
        name: gear.category.name,
        path: gear.category.path,
        id: gear.category.id,
      }
    : undefined;
  const owner = gear.category?.owner
    ? { name: gear.category.owner.name, code: gear.category.owner.code }
    : undefined;
  const code = gear.category
    ? GearReferenceCodeGenerator.generate(gear.category, gear.id)
    : undefined;
  return { ...baseGear, category, owner, code };
}
