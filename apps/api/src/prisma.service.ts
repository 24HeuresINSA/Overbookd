import { Injectable, OnModuleInit } from "@nestjs/common";
import type { PostgresTransactionOptions } from "@prisma/orm-postgres/runtime";
import { createDatabase, Orm } from "./orm";

const UNIQUE_VIOLATION = "23505";

@Injectable()
export class PrismaService implements OnModuleInit {
  readonly orm: Orm;
  private readonly database: ReturnType<typeof createDatabase>;

  constructor() {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not defined");
    }

    this.database = createDatabase(url);
    this.orm = this.database.orm.public;
  }

  async onModuleInit() {
    await this.database.connect();
  }

  /** Await each query before sending the next one: a transaction runs them on a single connection. */
  transaction<T>(
    run: (orm: Orm) => Promise<T>,
    options?: PostgresTransactionOptions,
  ): Promise<T> {
    return this.database.transaction((tx) => run(tx.orm.public), options);
  }

  isUniqueConstraintViolation(e: unknown): boolean {
    return (
      e instanceof Error && "sqlState" in e && e.sqlState === UNIQUE_VIOLATION
    );
  }
}
