import { Injectable, UnauthorizedException } from "@nestjs/common";
import {
  FestivalTask,
  Mobilization,
  PrepareFestivalTask,
  TeamMobilization,
  UpdateMobilization,
  Volunteer,
} from "@overbookd/festival-event";
import { ALL_TEAM_MEMBERS } from "@overbookd/festival-event-constants";
import { AddMobilizationForm } from "@overbookd/http";
import { AFFECT_VOLUNTEER } from "@overbookd/permission";
import { RequestHydratedUser } from "../../../../authentication-zitadel/request-hydrated-user";
import { Adherents } from "../../common/festival-task-common.model";

@Injectable()
export class MobilizationSectionService {
  constructor(
    private readonly prepare: PrepareFestivalTask,
    private readonly adherents: Adherents,
  ) {}

  async add(
    id: FestivalTask["id"],
    form: AddMobilizationForm,
    user: RequestHydratedUser,
  ): Promise<FestivalTask> {
    if (
      form.teams.some(({ count }) => count === ALL_TEAM_MEMBERS) &&
      !user.can(AFFECT_VOLUNTEER)
    )
      throw new UnauthorizedException(
        "Tu ne peux pas mobiliser tous les membres d'une équipe.",
      );

    const [instigator, volunteers] = await Promise.all([
      this.adherents.findOne(user.id),
      this.adherents.findMatching(form.volunteers),
    ]);
    const mobilization = { ...form, volunteers };

    return this.prepare.addMobilization(id, mobilization, instigator!);
  }

  async update(
    ftId: FestivalTask["id"],
    mobilizationId: Mobilization["id"],
    mobilization: UpdateMobilization,
    user: RequestHydratedUser,
  ): Promise<FestivalTask> {
    const instigator = (await this.adherents.findOne(user.id))!;
    return this.prepare.updateMobilization(
      ftId,
      mobilizationId,
      mobilization,
      instigator,
    );
  }

  async remove(
    id: FestivalTask["id"],
    mobilizationId: Mobilization["id"],
    user: RequestHydratedUser,
  ): Promise<FestivalTask> {
    const instigator = (await this.adherents.findOne(user.id))!;
    return this.prepare.removeMobilization(id, mobilizationId, instigator);
  }

  addTeam(
    ftId: FestivalTask["id"],
    mobilizationId: Mobilization["id"],
    team: TeamMobilization,
    user: RequestHydratedUser,
  ): Promise<FestivalTask> {
    if (team.count === ALL_TEAM_MEMBERS && !user.can(AFFECT_VOLUNTEER))
      throw new UnauthorizedException(
        "Tu ne peux pas mobiliser tous les membres d'une équipe.",
      );

    return this.prepare.addTeamToMobilization(ftId, mobilizationId, team);
  }

  removeTeam(
    ftId: FestivalTask["id"],
    mobilizationId: Mobilization["id"],
    team: string,
  ): Promise<FestivalTask> {
    return this.prepare.removeTeamFromMobilization(ftId, mobilizationId, team);
  }

  async addVolunteer(
    ftId: FestivalTask["id"],
    mobilizationId: Mobilization["id"],
    volunteerId: Volunteer["id"],
  ): Promise<FestivalTask> {
    const adherent = (await this.adherents.findOne(volunteerId))!;
    return this.prepare.addVolunteerToMobilization(
      ftId,
      mobilizationId,
      adherent,
    );
  }

  removeVolunteer(
    ftId: FestivalTask["id"],
    mobilizationId: Mobilization["id"],
    volunteerId: Volunteer["id"],
  ): Promise<FestivalTask> {
    return this.prepare.removeVolunteerFromMobilization(
      ftId,
      mobilizationId,
      volunteerId,
    );
  }
}
