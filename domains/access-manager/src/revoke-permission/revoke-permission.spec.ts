import {
  AFFECT_TEAM,
  Permission,
  READ_FA,
  READ_LOGISTIC_INVENTORY,
  WRITE_FA,
  WRITE_LOGISTIC_INVENTORY,
} from "@overbookd/permission";
import { HARD, LOG_MATOS, SOFT } from "@overbookd/team-code";
import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryEvents } from "./events.inmemory";
import {
  PERMISSION_REVOKED,
  RevokePermission,
  Team,
} from "./revoke-permission";
import { InMemoryTeams } from "./teams.inmemory";

let teams: InMemoryTeams;
let events: InMemoryEvents;
let revokePermission: RevokePermission;
const initialTeamPermissions = (): Map<Team, Permission[]> =>
  new Map([
    [
      HARD,
      [WRITE_FA, READ_FA, READ_LOGISTIC_INVENTORY, WRITE_LOGISTIC_INVENTORY],
    ],
    [SOFT, [READ_FA]],
    [LOG_MATOS, [WRITE_LOGISTIC_INVENTORY, AFFECT_TEAM]],
  ]);

type TestHelper = { permission: Permission; team: Team };

describe("Revoke permission", () => {
  beforeEach(() => {
    events = new InMemoryEvents();
    teams = new InMemoryTeams(initialTeamPermissions());
    revokePermission = new RevokePermission(teams, events);
  });
  describe.each<TestHelper>([
    { permission: WRITE_FA, team: HARD },
    { permission: WRITE_LOGISTIC_INVENTORY, team: HARD },
    { permission: READ_FA, team: SOFT },
    { permission: AFFECT_TEAM, team: LOG_MATOS },
  ])(
    "when team $team had the permission $permission",
    ({ permission, team }) => {
      const revokingPermission = { permission, from: team };
      it("should apply without issue", async () => {
        await expect(
          revokePermission.apply(revokingPermission),
        ).resolves.not.toThrow();
      });
      it("should not have the permission anymore", async () => {
        await revokePermission.apply(revokingPermission);
        expect(teams.permissionsOf(team)).not.toContainEqual(permission);
      });
      it("should publish a permission revoked event", async () => {
        const expectedEvent = {
          type: PERMISSION_REVOKED,
          data: revokingPermission,
        };

        await revokePermission.apply(revokingPermission);

        expect(events.all).toHaveLength(1);
        expect(events.all).toContainEqual(expectedEvent);
      });
    },
  );
  describe("when a team does not have the permission", () => {
    const permission = WRITE_FA;
    const revokingPermission = { permission, from: SOFT } as const;
    it("should apply without issue", async () => {
      await expect(
        revokePermission.apply(revokingPermission),
      ).resolves.not.toThrow();
    });
    it("should not publish a permission revoked event", async () => {
      await revokePermission.apply(revokingPermission);

      expect(events.all).toHaveLength(0);
    });
  });
  describe("when the team does not exist", () => {
    const permission = WRITE_FA;
    const revokingPermission = { permission, from: "unknown" } as const;
    it("should apply without issue", async () => {
      await expect(
        revokePermission.apply(revokingPermission),
      ).resolves.not.toThrow();
    });
    it("should not publish a permission revoked event", async () => {
      await revokePermission.apply(revokingPermission);

      expect(events.all).toHaveLength(0);
    });
  });
});
