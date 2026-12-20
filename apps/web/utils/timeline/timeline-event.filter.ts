import type { TimelineEvent } from "@overbookd/http";
import type { Team } from "@overbookd/team";

export function filterEventsByRequiredTeams(
  events: TimelineEvent[],
  requiredTeams: Team[],
): TimelineEvent[] {
  const requiredTeamCodes = requiredTeams.map(({ code }) => code);
  if (requiredTeamCodes.length === 0) return [...events];

  return events
    .map((event) => ({
      ...event,
      tasks: event.tasks
        .map((task) => ({
          ...task,
          mobilizations: task.mobilizations.filter(({ teams }) =>
            requiredTeamCodes.some((code) => teams.includes(code)),
          ),
        }))
        .filter(({ mobilizations }) => mobilizations.length > 0),
    }))
    .filter(({ tasks }) => tasks.length > 0);
}
