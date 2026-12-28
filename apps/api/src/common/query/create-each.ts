type Creatable<Row, Creation> = {
  create: (rows: readonly Row[]) => Creation;
};

/** Prisma refuses to create an empty list of related rows. */
export function createEach<Row, Creation>(
  relation: Creatable<Row, Creation>,
  rows: readonly NoInfer<Row>[],
): Creation | [] {
  return rows.length > 0 ? relation.create(rows) : [];
}
