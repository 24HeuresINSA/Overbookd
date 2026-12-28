const RECORD_NOT_FOUND = "No record was found to update or delete";

export async function existing<Row>(
  write: PromiseLike<Row | null>,
): Promise<Row> {
  const row = await write;
  if (row === null) throw new Error(RECORD_NOT_FOUND);
  return row;
}

/** For tables without a primary key, where Prisma can only count the written rows. */
export async function atLeastOne(write: PromiseLike<number>): Promise<void> {
  const count = await write;
  if (count === 0) throw new Error(RECORD_NOT_FOUND);
}
