import { updateItemToList } from "@overbookd/list";
import type { Edition, Editions, TeamCarryOver } from "./edition.js";

export class InMemoryEditions implements Editions {
  startedWith: TeamCarryOver[] = [];

  constructor(private editions: Edition[]) {}

  async all(): Promise<Edition[]> {
    return this.editions.toSorted((a, b) => b.id - a.id);
  }

  async latest(): Promise<Edition> {
    const [latest] = await this.all();
    return latest;
  }

  async find(id: Edition["id"]): Promise<Edition | undefined> {
    return this.editions.find((edition) => edition.id === id);
  }

  async save(edition: Edition): Promise<Edition> {
    const index = this.editions.findIndex(({ id }) => id === edition.id);
    this.editions = updateItemToList(this.editions, index, edition);
    return edition;
  }

  async startAfter(
    previous: Edition,
    next: Edition,
    teamsCarriedOver: TeamCarryOver[],
  ): Promise<Edition> {
    await this.save(previous);
    this.editions = [...this.editions, next];
    this.startedWith = teamsCarriedOver;
    return next;
  }
}
