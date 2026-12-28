import type {
  DefaultModelRow,
  ModelAccessor,
} from "@prisma/orm-postgres/orm-client";
import postgres from "@prisma/orm-postgres/runtime";
import { contractFromJson } from "@prisma/orm-postgres/static";
import type { Contract } from "./generated/prisma/contract.d.js";
import contractJson from "./generated/prisma/contract.json";

const contract = contractFromJson<Contract>(contractJson);

export function createDatabase(url: string) {
  return postgres({ contract, url });
}

/** Declares reusable query fragments: it has no connection, so it can't run a query. */
export const orm = postgres({ contract }).orm.public;

export type Orm = typeof orm;

export type FieldsOf<Model extends keyof Orm> = ModelAccessor<
  Contract,
  Model,
  "public"
>;

export type JsonValue = DefaultModelRow<Contract, "Configuration">["value"];

type NeverNull = { readonly kind: "includeScalar" };

/**
 * Prisma types a relation to one row as nullable as soon as its selection is refined.
 * Use this on a relation that always has a row: a required foreign key and no filter.
 */
export function required<Selection>(selection: Selection) {
  return selection as Selection & NeverNull;
}
