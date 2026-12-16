import { AsyncLocalStorage } from "node:async_hooks";

type RequestedEdition = {
  id: number;
  isReadOnly: boolean;
  isHidden: boolean;
  isCurrent: boolean;
  currentId: number;
};

type Scope = { edition: RequestedEdition | null };

const storage = new AsyncLocalStorage<Scope>();

export const EditionContext = {
  run<T>(edition: RequestedEdition | null, callback: () => T): T {
    return storage.run({ edition }, callback);
  },

  runAcrossEditions<T>(query: () => PromiseLike<T>): Promise<T> {
    return runAwaited({ edition: null }, query);
  },

  runInCurrentEdition<T>(query: () => PromiseLike<T>): Promise<T> {
    const requested = EditionContext.edition;
    if (!requested) return runAwaited({ edition: null }, query);
    const current: RequestedEdition = {
      id: requested.currentId,
      isReadOnly: false,
      isHidden: false,
      isCurrent: true,
      currentId: requested.currentId,
    };
    return runAwaited({ edition: current }, query);
  },

  get edition(): RequestedEdition | null {
    return storage.getStore()?.edition ?? null;
  },

  // Domain events are published synchronously, inside the request that
  // triggers them: their subscribers read the edition of that request
  get isCurrent(): boolean {
    return EditionContext.edition?.isCurrent ?? true;
  },

  get id(): number {
    const edition = EditionContext.edition;
    if (!edition) throw new Error("No edition requested in this context");
    return edition.id;
  },
};

// Prisma queries only run once awaited: await them inside the scope
function runAwaited<T>(scope: Scope, query: () => PromiseLike<T>): Promise<T> {
  return storage.run(scope, async () => await query());
}
