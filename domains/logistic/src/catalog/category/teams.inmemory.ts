import { CategoryOwner } from "./category";
import { CatalogTeams } from "./category-manager";

export class InMemoryCatalogTeams implements CatalogTeams {
  constructor(private teams: CategoryOwner[] = []) {}

  getTeam(code: string): Promise<CategoryOwner | undefined> {
    return Promise.resolve(this.teams.find((team) => team.code === code));
  }
}
