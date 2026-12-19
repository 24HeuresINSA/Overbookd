import { WithoutConflicts } from "../volunteer-conflicts";
import { FestivalTasksForPrepare } from "./prepare";

export class InMemoryFestivalTasks implements FestivalTasksForPrepare {
  constructor(private tasks: WithoutConflicts[]) {}

  findById(ftId: number): Promise<WithoutConflicts | null> {
    return Promise.resolve(this.tasks.find(({ id }) => id === ftId) ?? null);
  }

  save(task: WithoutConflicts): Promise<WithoutConflicts> {
    this.tasks = this.tasks.map((current) =>
      current.id !== task.id ? current : task,
    );

    return Promise.resolve(task);
  }
}
