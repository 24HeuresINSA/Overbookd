import type {
  TimelineEvent,
  TimelineMobilization,
  TimelineTask,
} from "@overbookd/http";
import type { Team } from "@overbookd/team";
import { describe, expect, it } from "vitest";
import { filterEventsByRequiredTeams } from "./timeline-event.filter";

const buildTeam = (code: string): Team => ({
  code,
  name: code,
  color: "primary",
  icon: "mdi-account",
});

const buildMobilization = (
  start: string,
  teams: string[],
): TimelineMobilization => ({
  start: new Date(start),
  end: new Date(new Date(start).getTime() + 60 * 60 * 1000),
  teams,
  assignments: [],
});

const buildTask = (
  id: number,
  mobilizations: TimelineMobilization[],
): TimelineTask => ({
  id,
  name: `Task ${id}`,
  appointment: "QG",
  mobilizations,
  topPriority: false,
});

const buildEvent = (id: number, tasks: TimelineTask[]): TimelineEvent => ({
  activity: { id, name: `Activity ${id}`, team: "orga" },
  tasks,
});

describe("Filter timeline events by required teams", () => {
  it("should keep every event when no required team is selected", () => {
    const events = [
      buildEvent(1, [
        buildTask(1, [buildMobilization("2026-05-23T18:00:00Z", ["hard"])]),
      ]),
    ];

    expect(filterEventsByRequiredTeams(events, [])).toEqual(events);
  });

  it("should only keep mobilizations, tasks and events matching the required team", () => {
    const personneMobilization = buildMobilization("2026-05-23T18:00:00Z", [
      "personne",
    ]);
    const hardMobilization = buildMobilization("2026-05-23T19:00:00Z", [
      "hard",
    ]);
    const matchingTask = buildTask(1, [personneMobilization, hardMobilization]);
    const events = [
      buildEvent(1, [matchingTask, buildTask(2, [hardMobilization])]),
      buildEvent(2, [buildTask(3, [hardMobilization])]),
    ];

    const filtered = filterEventsByRequiredTeams(events, [
      buildTeam("personne"),
    ]);

    expect(filtered).toEqual([
      buildEvent(1, [buildTask(1, [personneMobilization])]),
    ]);
  });

  it("should keep mobilizations matching any selected required team", () => {
    const personneMobilization = buildMobilization("2026-05-23T18:00:00Z", [
      "personne",
    ]);
    const hardMobilization = buildMobilization("2026-05-23T19:00:00Z", [
      "hard",
    ]);
    const confianceMobilization = buildMobilization("2026-05-23T20:00:00Z", [
      "confiance",
    ]);
    const events = [
      buildEvent(1, [
        buildTask(1, [
          personneMobilization,
          hardMobilization,
          confianceMobilization,
        ]),
      ]),
    ];

    const filtered = filterEventsByRequiredTeams(events, [
      buildTeam("personne"),
      buildTeam("confiance"),
    ]);

    expect(filtered).toEqual([
      buildEvent(1, [
        buildTask(1, [personneMobilization, confianceMobilization]),
      ]),
    ]);
  });
});
