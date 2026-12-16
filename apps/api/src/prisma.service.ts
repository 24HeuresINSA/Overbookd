import { AsyncLocalStorage } from "node:async_hooks";
import { Injectable } from "@nestjs/common";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaClientKnownRequestError } from "./generated/prisma/internal/prismaNamespace";
import { PrismaPg } from "@prisma/adapter-pg";
import { EditionContext } from "./edition/edition.context";

@Injectable()
export class PrismaService extends PrismaClient {
  constructor() {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not defined");
    }

    const adapter = new PrismaPg({ connectionString: url });
    super({ adapter });
    // Returning the extended client keeps every `PrismaService` injection untouched
    return scopeToRequestedEdition(this) as unknown as PrismaService;
  }
}

type RawExecutor = Pick<PrismaClient, "$executeRaw">;
type TransactionOptions = Parameters<PrismaClient["$transaction"]>[1];

const scopedTransaction = new AsyncLocalStorage<true>();

const setEdition = (db: RawExecutor, id: number) =>
  db.$executeRaw`SELECT set_config('app.edition', ${id.toString()}, true)`;
const setRestrictedRole = (db: RawExecutor) =>
  db.$executeRaw`SET LOCAL ROLE overbookd_app`;

/**
 * Postgres row level security (see the add_editions migration) only shows
 * the rows of `app.edition`, for the non superuser role `overbookd_app`.
 * Both settings are local to a transaction: a query outside a transaction
 * gets its own, and a transaction sets them once before its queries.
 */
function scopeToRequestedEdition(client: PrismaClient) {
  const extended = client.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          const edition = EditionContext.edition;
          if (!edition || scopedTransaction.getStore()) return query(args);

          const [, , result] = await client.$transaction([
            setEdition(client, edition.id),
            setRestrictedRole(client),
            query(args) as never,
          ]);
          return result;
        },
      },
    },
  });

  // Prisma moves a query into the transaction that runs it: wrapping each
  // query of a transaction in its own one would split the transaction
  const $transaction = (queries: unknown, options?: TransactionOptions) => {
    const edition = EditionContext.edition;
    if (!edition) return extended.$transaction(queries as never, options);

    return scopedTransaction.run(true, async () => {
      if (Array.isArray(queries)) {
        const scope = [
          setEdition(extended, edition.id),
          setRestrictedRole(extended),
        ];
        const results: unknown[] = await extended.$transaction(
          [...scope, ...queries] as never,
          options,
        );
        return results.slice(scope.length);
      }
      const interactive = queries as (tx: RawExecutor) => Promise<unknown>;
      return extended.$transaction(async (tx) => {
        await setEdition(tx, edition.id);
        await setRestrictedRole(tx);
        return interactive(tx);
      }, options);
    });
  };

  return new Proxy(extended, {
    get: (target, property) =>
      property === "$transaction"
        ? $transaction
        : Reflect.get(target, property),
  });
}

export function isUniqueConstraintViolation(e: unknown): boolean {
  return e instanceof PrismaClientKnownRequestError && e.code === "P2002";
}
