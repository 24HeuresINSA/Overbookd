import { numberGenerator, updateItemToList } from "@overbookd/list";
import type { Registree } from "./newcomer";
import type {
  NewcomerRepository,
  NewcomerToCreate,
  NewcomerToUpsert,
} from "./register-newcomer";

type StoredRegistree = Registree & { oidcId: string };

export class InMemoryNewcomerRepository implements NewcomerRepository {
  private idGenerator: Generator<number>;

  constructor(
    private storedRegistrees: StoredRegistree[] = [],
    private readonly currentApplicantIds: number[] = [],
  ) {
    this.idGenerator = numberGenerator(storedRegistrees.length + 1);
  }

  get registrees(): StoredRegistree[] {
    return this.storedRegistrees;
  }

  isEmailUsed(email: string): Promise<boolean> {
    return Promise.resolve(
      this.storedRegistrees.some((registree) => registree.email === email),
    );
  }

  hasCurrentApplication(id: number): Promise<boolean> {
    return Promise.resolve(this.currentApplicantIds.includes(id));
  }

  create(fulfilledForm: NewcomerToCreate): Promise<Registree> {
    const registree: StoredRegistree = {
      ...fulfilledForm,
      id: this.idGenerator.next().value,
    };
    this.storedRegistrees = [...this.storedRegistrees, registree];
    const { oidcId: _oidcId, ...publicRegistree } = registree;
    return Promise.resolve(publicRegistree);
  }

  upsert(fulfilledForm: NewcomerToUpsert): Promise<Registree> {
    const { id: existingId, ...data } = fulfilledForm;
    const existingIndex =
      existingId !== undefined
        ? this.storedRegistrees.findIndex((r) => r.id === existingId)
        : this.storedRegistrees.findIndex((r) => r.oidcId === data.oidcId);

    const existing =
      existingIndex !== -1 ? this.storedRegistrees.at(existingIndex) : null;

    if (existing) {
      const updated: StoredRegistree = { ...data, id: existing.id };
      this.storedRegistrees = updateItemToList(
        this.storedRegistrees,
        existingIndex,
        updated,
      );
      const { oidcId: _oidcId, ...publicRegistree } = updated;
      return Promise.resolve(publicRegistree);
    }

    const created: StoredRegistree = {
      ...data,
      id: this.idGenerator.next().value,
    };
    this.storedRegistrees = [...this.storedRegistrees, created];
    const { oidcId: _oidcId, ...publicRegistree } = created;
    return Promise.resolve(publicRegistree);
  }
}
